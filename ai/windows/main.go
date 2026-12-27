// SPDX-License-Identifier: Apache-2.0

// 모아: 내 컴퓨터에서만 돌아가는 AI 채팅 프로그램.
//
// 창(ui.html)과 llama.cpp 의 llama-server 를 이어 줍니다. 대화는 이 컴퓨터 밖으로
// 나가지 않고, 인터넷은 처음에 기반 모델을 받을 때만 씁니다.
package main

import (
	"bytes"
	"context"
	"crypto/rand"
	"crypto/sha256"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

const (
	appPort = 17860 // 고정해야 창을 다시 열어도 대화 기록(localStorage)이 남습니다

	modelFile = "Qwen3.5-4B-Q4_K_M.gguf"

	contextTokens = 16384
	answerTokens  = 4096
)

// 기반 모델. 버전을 고정하고 해시를 확인합니다. (var 인 이유는 테스트에서 바꾸기 위해서입니다)
var (
	modelSize int64 = 3032091584
	modelHash       = "217002fa8008ef4fc6d548353a3aebef055a96e6ff8e0e2c0953ef8254a89c14"
	modelURL        = "https://huggingface.co/ggml-org/Qwen3.5-4B-GGUF/resolve/8d43d974efc48399cb58957ad49c8b26bf5a109c/" + modelFile
)

//go:embed ui.html
var page []byte

// build.py 가 ai/config.py 에서 만듭니다. {name} 자리에 AI 이름이 들어갑니다.
//
//go:embed prompt.txt
var prompt string

type app struct {
	dir     string // 프로그램 폴더 (engine/, moa-lora.gguf)
	data    string // 모델과 기록을 두는 폴더
	addr    string
	key     string // llama-server 를 이 프로그램만 쓰게 하는 임시 열쇠
	backend string

	mu      sync.Mutex
	phase   string // need_runtime, installing, need_model, downloading, checking, starting, ready, error
	message string
	done    atomic.Int64
	engine  *exec.Cmd

	windows  atomic.Int64
	lastSeen atomic.Int64
}

func main() {
	exe, err := os.Executable()
	if err != nil {
		fatal(err)
	}
	a := &app{dir: filepath.Dir(exe), data: dataDir(), phase: "starting", key: randomKey()}
	if err := os.MkdirAll(a.data, 0o755); err != nil {
		fatal(fmt.Errorf("폴더를 만들 수 없습니다: %w", err))
	}
	if f, err := os.Create(filepath.Join(a.data, "moa.log")); err == nil {
		log.SetOutput(f)
	}

	a.addr = fmt.Sprintf("127.0.0.1:%d", appPort)
	listener, err := net.Listen("tcp", a.addr)
	if err != nil {
		if alreadyRunning(a.addr) {
			openWindow("http://" + a.addr)
			return
		}
		fatal(fmt.Errorf("%d번 포트를 다른 프로그램이 쓰고 있습니다. 컴퓨터를 다시 시작한 뒤 열어 주세요", appPort))
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /{$}", a.servePage)
	mux.HandleFunc("GET /api/ping", func(w http.ResponseWriter, _ *http.Request) { io.WriteString(w, "moa") })
	mux.HandleFunc("GET /api/state", a.serveState)
	mux.HandleFunc("GET /api/alive", a.serveAlive)
	mux.HandleFunc("POST /api/start", a.serveStart)
	mux.HandleFunc("POST /api/chat", a.serveChat)
	go func() { log.Println(http.Serve(listener, a.onlyLocal(mux))) }()

	if info, err := os.Stat(a.modelPath() + ".part"); err == nil {
		a.done.Store(info.Size())
	}
	if !runtimeReady() {
		a.set("need_runtime", "")
	} else if a.modelReady() {
		go a.startEngine()
	} else {
		a.set("need_model", "")
	}
	if os.Getenv("MOA_NO_WINDOW") == "" {
		openWindow("http://" + a.addr)
	}
	a.waitForClose()
	a.stopEngine()
}

// onlyLocal 은 다른 웹사이트가 브라우저를 통해 이 프로그램에 말을 거는 것을 막습니다.
func (a *app) onlyLocal(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if r.Host != a.addr || (origin != "" && origin != "http://"+a.addr) {
			http.Error(w, "forbidden", http.StatusForbidden)
			return
		}
		if r.Method == http.MethodPost && r.Header.Get("Content-Type") != "application/json" {
			http.Error(w, "json only", http.StatusUnsupportedMediaType)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (a *app) servePage(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Content-Security-Policy",
		"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
	w.Write(page)
}

func (a *app) serveState(w http.ResponseWriter, _ *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{
		"phase": a.phase, "message": a.message, "done": a.done.Load(), "total": modelSize, "folder": a.data,
	})
}

// serveAlive 는 창이 열려 있는 동안 이어져 있는 연결입니다. 모두 끊기면 프로그램을 끝냅니다.
func (a *app) serveAlive(w http.ResponseWriter, r *http.Request) {
	a.windows.Add(1)
	defer func() {
		a.lastSeen.Store(time.Now().UnixNano())
		a.windows.Add(-1)
	}()
	w.Header().Set("Content-Type", "text/event-stream")
	io.WriteString(w, "data: ok\n\n")
	http.NewResponseController(w).Flush()
	<-r.Context().Done()
}

func (a *app) waitForClose() {
	a.lastSeen.Store(time.Now().Add(2 * time.Minute).UnixNano()) // 창이 처음 뜰 때까지는 넉넉히 기다립니다
	for {
		time.Sleep(time.Second)
		if a.windows.Load() == 0 && time.Since(time.Unix(0, a.lastSeen.Load())) > 8*time.Second {
			return
		}
	}
}

func (a *app) set(phase, message string) {
	a.mu.Lock()
	a.phase, a.message = phase, message
	a.mu.Unlock()
	log.Println(phase, message)
}

func (a *app) fail(message string, err error) {
	log.Println("오류:", err)
	a.set("error", message)
}

// serveStart 는 사용자가 "설치하기", "받기 시작", "다시 시도" 를 눌렀을 때 불립니다.
func (a *app) serveStart(w http.ResponseWriter, _ *http.Request) {
	a.mu.Lock()
	from := a.phase
	idle := from == "need_runtime" || from == "need_model" || from == "error"
	if idle {
		a.phase, a.message = "starting", ""
	}
	a.mu.Unlock()
	if idle {
		go a.advance(from)
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *app) advance(from string) {
	if !runtimeReady() {
		a.set("installing", "")
		// "설치됐지만 재부팅 권장" 도 오류 코드로 오기 때문에 실제로 깔렸는지로 판단합니다
		if err := a.installRuntime(); !runtimeReady() {
			a.fail("구성 요소를 설치하지 못했습니다. 다시 시도하거나, "+runtimeURL+" 을 직접 받아 설치한 뒤 다시 열어 주세요.", fmt.Errorf("런타임 설치: %v", err))
			return
		}
		if !a.modelReady() && from == "need_runtime" {
			a.set("need_model", "") // 3GB 를 받기 전에 한 번 더 확인을 받습니다
			return
		}
	}
	if !a.modelReady() {
		a.set("downloading", "")
		if err := a.download(); err != nil {
			a.fail("모델을 받지 못했습니다. 인터넷 연결과 남은 저장 공간(4GB 이상)을 확인해 주세요. 받은 부분은 저장돼 있어 이어서 받습니다.", err)
			return
		}
	}
	a.startEngine()
}

// 엔진이 쓰는 마이크로소프트 공식 구성 요소. 대부분의 컴퓨터에는 이미 있습니다.
const runtimeURL = "https://aka.ms/vs/17/release/vc_redist.x64.exe"

func (a *app) installRuntime() error {
	client := http.Client{Timeout: 10 * time.Minute}
	response, err := client.Get(runtimeURL)
	if err != nil {
		return err
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return errors.New(response.Status)
	}
	path := filepath.Join(a.data, "vc_redist.x64.exe")
	defer os.Remove(path)
	f, err := os.Create(path)
	if err != nil {
		return err
	}
	_, err = io.Copy(f, response.Body)
	if err := errors.Join(err, f.Close()); err != nil {
		return err
	}
	return runInstaller(path)
}

func (a *app) modelPath() string { return filepath.Join(a.data, modelFile) }

func (a *app) modelReady() bool {
	info, err := os.Stat(a.modelPath())
	return err == nil && info.Size() == modelSize
}

func (a *app) download() error {
	part := a.modelPath() + ".part"
	var err error
	for try := 0; try < 5; try++ {
		if try > 0 {
			log.Println("다시 연결:", err)
			time.Sleep(time.Duration(try) * 2 * time.Second)
		}
		if err = a.downloadOnce(part); err == nil {
			break
		}
	}
	if err != nil {
		return err
	}
	a.set("checking", "")
	if err := checkHash(part); err != nil {
		os.Remove(part)
		return err
	}
	return os.Rename(part, a.modelPath())
}

func (a *app) downloadOnce(part string) error {
	f, err := os.OpenFile(part, os.O_CREATE|os.O_WRONLY, 0o644)
	if err != nil {
		return err
	}
	defer f.Close()
	have, err := f.Seek(0, io.SeekEnd)
	if err != nil {
		return err
	}
	if have > modelSize {
		have = 0
	}
	a.done.Store(have)
	if have == modelSize {
		return nil
	}
	// 30초 동안 한 글자도 못 받으면 끊고 다시 이어받습니다
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	stall := time.AfterFunc(30*time.Second, cancel)
	defer stall.Stop()
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, modelURL, nil)
	if err != nil {
		return err
	}
	if have > 0 {
		request.Header.Set("Range", fmt.Sprintf("bytes=%d-", have))
	}
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		return err
	}
	defer response.Body.Close()
	switch response.StatusCode {
	case http.StatusPartialContent:
	case http.StatusOK:
		have = 0
	default:
		return fmt.Errorf("서버 응답 %s", response.Status)
	}
	if err := f.Truncate(have); err != nil {
		return err
	}
	if _, err := f.Seek(have, io.SeekStart); err != nil {
		return err
	}
	buffer := make([]byte, 1<<20)
	for {
		n, err := response.Body.Read(buffer)
		if n > 0 {
			stall.Reset(30 * time.Second)
			if _, err := f.Write(buffer[:n]); err != nil {
				return err
			}
			a.done.Add(int64(n))
		}
		if err == io.EOF {
			break
		}
		if err != nil {
			return err
		}
	}
	if a.done.Load() != modelSize {
		return errors.New("파일이 중간에 끊겼습니다")
	}
	return f.Close()
}

func checkHash(path string) error {
	f, err := os.Open(path)
	if err != nil {
		return err
	}
	defer f.Close()
	h := sha256.New()
	if _, err := io.Copy(h, f); err != nil {
		return err
	}
	if got := hex.EncodeToString(h.Sum(nil)); got != modelHash {
		return fmt.Errorf("모델 파일이 손상됐습니다 (%s)", got)
	}
	return nil
}

func (a *app) startEngine() {
	a.set("starting", "")
	port, err := freePort()
	if err != nil {
		a.fail("프로그램을 시작하지 못했습니다.", err)
		return
	}
	a.backend = fmt.Sprintf("http://127.0.0.1:%d", port)
	cmd := exec.Command(filepath.Join(a.dir, "engine", engineName),
		"-m", a.modelPath(), "--lora", filepath.Join(a.dir, "moa-lora.gguf"),
		"--host", "127.0.0.1", "--port", fmt.Sprint(port),
		"-c", fmt.Sprint(contextTokens), "-np", "1", "--jinja", "--no-webui")
	cmd.Dir = filepath.Join(a.dir, "engine")
	cmd.Env = append(os.Environ(), "LLAMA_API_KEY="+a.key)
	if f, err := os.Create(filepath.Join(a.data, "engine.log")); err == nil {
		defer f.Close()
		cmd.Stdout, cmd.Stderr = f, f
	}
	if err := startHidden(cmd); err != nil {
		a.fail("AI 엔진을 실행하지 못했습니다. 압축을 모두 풀었는지, 백신이 engine 폴더를 막지 않았는지 확인해 주세요.", err)
		return
	}
	a.mu.Lock()
	a.engine = cmd
	a.mu.Unlock()
	exited := make(chan error, 1)
	go func() { exited <- cmd.Wait() }()

	for ready := false; !ready; {
		select {
		case err := <-exited:
			a.fail("AI 엔진이 꺼졌습니다. 다른 프로그램을 닫아 메모리를 비운 뒤 다시 시도해 주세요. (메모리 8GB 이상 필요)", fmt.Errorf("시작 중 종료: %v", err))
			return
		case <-time.After(500 * time.Millisecond):
			if response, err := http.Get(a.backend + "/health"); err == nil {
				response.Body.Close()
				ready = response.StatusCode == http.StatusOK
			}
		}
	}
	a.set("ready", "")
	go func() {
		a.fail("AI 엔진이 갑자기 꺼졌습니다. 다시 시도를 눌러 주세요.", fmt.Errorf("종료: %v", <-exited))
	}()
}

func (a *app) stopEngine() {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.engine != nil && a.engine.Process != nil {
		a.engine.Process.Kill()
	}
}

type turn struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

func (a *app) serveChat(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Name     string `json:"name"`
		Think    bool   `json:"think"`
		Messages []turn `json:"messages"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4<<20)).Decode(&in); err != nil || len(in.Messages) == 0 {
		http.Error(w, "잘못된 요청입니다", http.StatusBadRequest)
		return
	}
	a.mu.Lock()
	ready := a.phase == "ready"
	a.mu.Unlock()
	if !ready {
		http.Error(w, "AI 가 아직 준비되지 않았습니다", http.StatusServiceUnavailable)
		return
	}
	system := turn{"system", strings.ReplaceAll(strings.TrimSpace(prompt), "{name}", in.Name)}
	messages, err := a.fit(r.Context(), system, in.Messages)
	if err != nil {
		log.Println("길이 확인 실패:", err)
		http.Error(w, "질문이 너무 길어요. 나눠서 보내 주세요.", http.StatusRequestEntityTooLarge)
		return
	}
	body := map[string]any{
		"messages": messages, "stream": true, "max_tokens": answerTokens,
		"temperature": 0.7, "top_p": 0.8, "top_k": 20, "min_p": 0,
		"chat_template_kwargs": map[string]any{"enable_thinking": in.Think},
	}
	if in.Think {
		body["temperature"], body["top_p"] = 1.0, 0.95
		body["max_tokens"] = answerTokens * 2
		// 추가 학습은 짧은 답변 위주라 추론까지 짧아집니다. 깊게 생각할 때는 기반 모델 그대로 씁니다
		body["lora"] = []map[string]any{{"id": 0, "scale": 0}}
	}
	response, err := a.call(r.Context(), "/v1/chat/completions", body)
	if err != nil {
		log.Println("답변 실패:", err)
		http.Error(w, "답변을 만들지 못했습니다", http.StatusBadGateway)
		return
	}
	defer response.Body.Close()
	w.Header().Set("Content-Type", "text/event-stream")
	flusher := http.NewResponseController(w)
	buffer := make([]byte, 16<<10)
	for {
		n, err := response.Body.Read(buffer)
		if n > 0 {
			if _, err := w.Write(buffer[:n]); err != nil {
				return // 창에서 멈춤을 누름. 연결이 끊기면 엔진도 멈춥니다
			}
			flusher.Flush()
		}
		if err != nil {
			return
		}
	}
}

// fit 은 대화가 모델이 기억할 수 있는 길이를 넘으면 오래된 것부터 뺍니다.
func (a *app) fit(ctx context.Context, system turn, history []turn) ([]turn, error) {
	for {
		messages := append([]turn{system}, history...)
		var all strings.Builder
		for _, m := range messages {
			all.WriteString(m.Content)
		}
		response, err := a.call(ctx, "/tokenize", map[string]any{"content": all.String()})
		if err != nil {
			return nil, err
		}
		var out struct {
			Tokens []json.RawMessage `json:"tokens"`
		}
		err = json.NewDecoder(response.Body).Decode(&out)
		response.Body.Close()
		if err != nil {
			return nil, err
		}
		// 메시지마다 붙는 구분 기호 몫으로 10 토큰씩 여유를 둡니다
		if len(out.Tokens)+10*len(messages) <= contextTokens-2*answerTokens {
			return messages, nil
		}
		if len(history) <= 2 {
			return nil, errors.New("한 번의 질문이 너무 깁니다")
		}
		history = history[2:]
	}
}

func (a *app) call(ctx context.Context, path string, body any) (*http.Response, error) {
	data, err := json.Marshal(body)
	if err != nil {
		return nil, err
	}
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, a.backend+path, bytes.NewReader(data))
	if err != nil {
		return nil, err
	}
	request.Header.Set("Content-Type", "application/json")
	request.Header.Set("Authorization", "Bearer "+a.key)
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		return nil, err
	}
	if response.StatusCode != http.StatusOK {
		defer response.Body.Close()
		text, _ := io.ReadAll(io.LimitReader(response.Body, 2000))
		return nil, fmt.Errorf("%s: %s", response.Status, text)
	}
	return response, nil
}

func alreadyRunning(addr string) bool {
	client := http.Client{Timeout: 3 * time.Second}
	response, err := client.Get("http://" + addr + "/api/ping")
	if err != nil {
		return false
	}
	defer response.Body.Close()
	text, _ := io.ReadAll(io.LimitReader(response.Body, 10))
	return string(text) == "moa"
}

func dataDir() string {
	if dir := os.Getenv("MOA_DATA"); dir != "" {
		return dir
	}
	base, err := os.UserCacheDir() // 윈도우에서는 %LOCALAPPDATA%
	if err != nil {
		fatal(err)
	}
	return filepath.Join(base, "Moa")
}

func freePort() (int, error) {
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return 0, err
	}
	defer l.Close()
	return l.Addr().(*net.TCPAddr).Port, nil
}

func randomKey() string {
	b := make([]byte, 24)
	rand.Read(b)
	return hex.EncodeToString(b)
}

func fatal(err error) {
	log.Println(err)
	showError(err.Error())
	os.Exit(1)
}
