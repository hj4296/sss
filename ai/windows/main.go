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
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

const (
	appPort = 17860 // 고정해야 창을 다시 열어도 대화 기록(localStorage)이 남습니다

	answerTokens = 4096
)

//go:embed ui.html
var page []byte

// build.py 가 ai/config.py 에서 만듭니다. {name} 자리에 AI 이름, {self} 자리에 모델 소개가 들어갑니다.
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
	note    string // 쓰는 동안 입력칸 아래에 보여 줄 주의
	model   *model
	cancel  context.CancelFunc // 받는 중일 때 멈추는 함수
	engine  *engine
	done    atomic.Int64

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
	mux.HandleFunc("POST /api/cancel", a.serveCancel)
	mux.HandleFunc("POST /api/delete", a.serveDelete)
	mux.HandleFunc("POST /api/chat", a.serveChat)
	go func() { log.Println(http.Serve(listener, a.onlyLocal(mux))) }()

	a.model = a.savedModel()
	if !runtimeReady() {
		a.set("need_runtime", "")
	} else if a.has(a.model) {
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
	list := []map[string]any{}
	for _, m := range models {
		list = append(list, map[string]any{
			"id": m.id, "title": m.title, "about": m.about, "needs": m.needs, "size": m.size(),
			"ready": a.has(m), "part": a.got(m),
		})
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{
		"phase": a.phase, "message": a.message, "note": a.note, "model": a.model.id, "models": list,
		"done": a.done.Load(), "total": a.model.size(), "folder": a.data,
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

// serveStart 는 사용자가 모델을 고르거나 "설치하기", "다시 시도" 를 눌렀을 때 불립니다.
func (a *app) serveStart(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Model string `json:"model"`
	}
	json.NewDecoder(http.MaxBytesReader(w, r.Body, 1000)).Decode(&in)
	picked := findModel(in.Model) // 비어 있으면 지금 모델 그대로
	a.mu.Lock()
	from := a.phase
	idle := from == "need_runtime" || from == "need_model" || from == "error" ||
		(from == "ready" && picked != nil && picked != a.model)
	if idle {
		if picked != nil {
			a.model = picked
		}
		a.phase, a.message = "starting", ""
	}
	a.mu.Unlock()
	if idle {
		go a.advance(from)
	}
	w.WriteHeader(http.StatusNoContent)
}

// serveCancel 은 모델 받기를 멈춥니다. 받은 부분은 남겨 두고 다음에 이어받습니다.
func (a *app) serveCancel(w http.ResponseWriter, _ *http.Request) {
	a.mu.Lock()
	if a.cancel != nil {
		a.cancel()
	}
	a.mu.Unlock()
	w.WriteHeader(http.StatusNoContent)
}

// serveDelete 는 쓰지 않는 모델 파일을 지웁니다.
func (a *app) serveDelete(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Model string `json:"model"`
	}
	json.NewDecoder(http.MaxBytesReader(w, r.Body, 1000)).Decode(&in)
	m := findModel(in.Model)
	a.mu.Lock()
	defer a.mu.Unlock()
	if m == nil || (m == a.model && a.phase != "need_model" && a.phase != "error") {
		http.Error(w, "쓰고 있는 모델은 지울 수 없어요", http.StatusConflict)
		return
	}
	for _, f := range m.files {
		for _, path := range []string{a.path(f), a.path(f) + ".part"} {
			if err := os.Remove(path); err != nil && !errors.Is(err, os.ErrNotExist) {
				log.Println("지우기 실패:", err)
				http.Error(w, "파일을 지우지 못했어요", http.StatusInternalServerError)
				return
			}
		}
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *app) advance(from string) {
	a.stopEngine()
	if !runtimeReady() {
		a.set("installing", "")
		// "설치됐지만 재부팅 권장" 도 오류 코드로 오기 때문에 실제로 깔렸는지로 판단합니다
		if err := a.installRuntime(); !runtimeReady() {
			a.fail("구성 요소를 설치하지 못했습니다. 다시 시도하거나, "+runtimeURL+" 을 직접 받아 설치한 뒤 다시 열어 주세요.", fmt.Errorf("런타임 설치: %v", err))
			return
		}
		if !a.has(a.model) && from == "need_runtime" {
			a.set("need_model", "") // 몇 GB 를 받기 전에 어떤 모델을 받을지 고릅니다
			return
		}
	}
	if !a.has(a.model) {
		ctx, cancel := context.WithCancel(context.Background())
		a.mu.Lock()
		a.cancel = cancel
		a.mu.Unlock()
		err := a.download(ctx)
		stopped := ctx.Err() != nil
		a.mu.Lock()
		a.cancel = nil
		a.mu.Unlock()
		cancel()
		var full noSpace
		switch {
		case err == nil:
		case stopped:
			a.set("need_model", "")
			return
		case errors.As(err, &full):
			a.fail(full.Error(), err)
			return
		default:
			a.fail(downloadProblem(err), err)
			return
		}
	}
	if err := os.WriteFile(a.choiceFile(), []byte(a.model.id), 0o644); err != nil {
		log.Println("고른 모델 저장 실패:", err)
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

// noSpace 는 저장 공간이 모자랄 때의 오류입니다.
type noSpace struct{ missing int64 }

func (e noSpace) Error() string {
	return fmt.Sprintf("C 드라이브에 빈 공간이 부족해요. %.1fGB 를 더 비운 뒤 다시 시도하거나, 더 작은 모델을 골라 주세요.", float64(e.missing)/1e9)
}

func (a *app) download(ctx context.Context) error {
	m := a.model
	a.done.Store(a.got(m))
	a.set("downloading", "")
	const spare = 1 << 30 // 저장 공간을 끝까지 채우면 윈도우가 느려지므로 1GB 를 남깁니다
	if free, err := diskFree(a.data); err != nil {
		log.Println("저장 공간 확인 실패:", err)
	} else if missing := m.size() - a.done.Load() + spare - free; missing > 0 {
		return noSpace{missing}
	}
	finished := make(chan struct{})
	defer close(finished)
	go func() { // 받는 동안 컴퓨터가 절전으로 들어가지 않게 합니다
		for {
			stayAwake()
			select {
			case <-finished:
				return
			case <-time.After(30 * time.Second):
			}
		}
	}()
	for _, f := range m.files {
		if a.hasFile(f) {
			continue
		}
		a.set("downloading", "")
		if err := a.downloadFile(ctx, f); err != nil {
			return err
		}
	}
	return nil
}

// 다시 연결하기 전에 기다리는 시간. 절전에서 깨어나거나 공유기가 다시 켜질 때까지 2분쯤 버팁니다.
var retryWaits = []time.Duration{2 * time.Second, 5 * time.Second, 10 * time.Second, 20 * time.Second, 30 * time.Second, 60 * time.Second}

var (
	errDamaged = errors.New("모델 파일이 손상됐습니다")
	errStalled = errors.New("30초 동안 받은 것이 없습니다")
)

// diskError 는 파일을 저장하다가 난 오류입니다. 다시 연결해도 나아지지 않습니다.
type diskError struct{ error }

// serverError 는 모델을 나눠 주는 사이트가 거절한 것입니다.
type serverError string

func (e serverError) Error() string { return "서버 응답 " + string(e) }

// plainError 는 오류에서 아주 긴 주소를 뺍니다.
func plainError(err error) error {
	var withURL *url.Error
	if errors.As(err, &withURL) {
		return withURL.Err
	}
	return err
}

// downloadProblem 은 받지 못한 이유와 할 일을 알려 줍니다.
func downloadProblem(err error) string {
	var disk diskError
	var server serverError
	text := "인터넷이 끊겼거나, 백신·VPN·공유기가 huggingface.co 를 막고 있는 것 같아요. 확인한 뒤 다시 시도를 누르면 받던 곳부터 이어서 받아요."
	switch {
	case errors.Is(err, errDamaged):
		text = "받은 파일이 손상돼서 지웠어요. 다시 시도를 누르면 그 파일만 새로 받아요."
	case errors.As(err, &disk):
		text = "받은 파일을 저장하지 못했어요. C 드라이브에 빈 공간이 있는지, 백신이 모아를 막지 않았는지 확인한 뒤 다시 시도해 주세요."
	case errors.As(err, &server):
		text = "모델을 나눠 주는 사이트(huggingface.co)가 지금 파일을 주지 않아요. 잠시 뒤에 다시 시도해 주세요. 받던 곳부터 이어서 받아요."
	}
	return text + "\n\n자세한 이유: " + plainError(err).Error()
}

func (a *app) downloadFile(ctx context.Context, want file) error {
	part := a.path(want) + ".part"
	// 큰 파일은 받는 동안 여러 번 끊길 수 있으므로, 조금이라도 더 받았으면 횟수를 처음부터 다시 셉니다
	var best int64
	for fails := 0; ; {
		err := a.downloadOnce(ctx, want, part)
		if err == nil {
			break
		}
		if ctx.Err() != nil {
			return ctx.Err()
		}
		var disk diskError
		if errors.As(err, &disk) {
			return err
		}
		if info, statErr := os.Stat(part); statErr == nil && info.Size() > best {
			best, fails = info.Size(), 0
		}
		if fails == len(retryWaits) {
			return err
		}
		log.Println("다시 연결:", plainError(err))
		a.set("downloading", "연결이 끊겨서 다시 잇고 있어요.")
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-time.After(retryWaits[fails]):
		}
		fails++
	}
	a.set("checking", "")
	if err := checkHash(part, want.hash); err != nil {
		os.Remove(part)
		return err
	}
	if err := os.Rename(part, a.path(want)); err != nil {
		return diskError{err}
	}
	return nil
}

func (a *app) downloadOnce(parent context.Context, want file, part string) error {
	f, err := os.OpenFile(part, os.O_CREATE|os.O_WRONLY, 0o644)
	if err != nil {
		return diskError{err}
	}
	defer f.Close()
	have, err := f.Seek(0, io.SeekEnd)
	if err != nil {
		return diskError{err}
	}
	if have > want.size {
		have = 0
	}
	if have == want.size {
		return nil
	}
	// 30초 동안 한 글자도 못 받으면 끊고 다시 이어받습니다
	ctx, cancel := context.WithCancelCause(parent)
	defer cancel(nil)
	stall := time.AfterFunc(30*time.Second, func() { cancel(errStalled) })
	defer stall.Stop()
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, want.url, nil)
	if err != nil {
		return err
	}
	if have > 0 {
		request.Header.Set("Range", fmt.Sprintf("bytes=%d-", have))
	}
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		if context.Cause(ctx) == errStalled {
			return errStalled
		}
		return err
	}
	defer response.Body.Close()
	switch response.StatusCode {
	case http.StatusPartialContent:
	case http.StatusOK:
		have = 0
	default:
		return serverError(response.Status)
	}
	if err := f.Truncate(have); err != nil {
		return diskError{err}
	}
	if _, err := f.Seek(have, io.SeekStart); err != nil {
		return diskError{err}
	}
	a.done.Store(a.got(a.model))
	a.set("downloading", "")
	buffer := make([]byte, 1<<20)
	for {
		n, err := response.Body.Read(buffer)
		if n > 0 {
			stall.Reset(30 * time.Second)
			if _, err := f.Write(buffer[:n]); err != nil {
				return diskError{err}
			}
			have += int64(n)
			a.done.Add(int64(n))
		}
		if err == io.EOF {
			break
		}
		if err != nil {
			if context.Cause(ctx) == errStalled {
				return errStalled
			}
			return err
		}
	}
	if have != want.size {
		return errors.New("파일이 중간에 끊겼습니다")
	}
	if err := f.Close(); err != nil {
		return diskError{err}
	}
	return nil
}

func checkHash(path, want string) error {
	f, err := os.Open(path)
	if err != nil {
		return err
	}
	defer f.Close()
	h := sha256.New()
	if _, err := io.Copy(h, f); err != nil {
		return err
	}
	if got := hex.EncodeToString(h.Sum(nil)); got != want {
		return fmt.Errorf("%w (%s)", errDamaged, got)
	}
	return nil
}

// engine 은 돌고 있는 llama-server 입니다.
type engine struct {
	cmd      *exec.Cmd
	exited   chan struct{} // 꺼지면 닫힙니다
	err      error
	stopping atomic.Bool // 일부러 끄는 중
}

func (a *app) startEngine() {
	a.set("starting", "")
	port, err := freePort()
	if err != nil {
		a.fail("프로그램을 시작하지 못했습니다.", err)
		return
	}
	a.backend = fmt.Sprintf("http://127.0.0.1:%d", port)
	// 램이 모자라면 엔진이 SSD 를 계속 다시 읽어서 훨씬 느려집니다
	note := ""
	if free := freeRAM(); free > 0 && free < a.model.ram {
		note = fmt.Sprintf("비어 있는 램이 %.1fGB라서 많이 느릴 수 있어요. 이 모델은 %.0fGB쯤 필요하니 다른 프로그램을 닫고 다시 열어 주세요.", free, a.model.ram)
		log.Println(note)
	}
	a.mu.Lock()
	a.note = note
	a.mu.Unlock()
	args := a.engineArgs(a.model, port)
	log.Println("엔진 설정:", strings.Join(args, " "))
	cmd := exec.Command(filepath.Join(a.dir, "engine", engineName), args...)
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
	e := &engine{cmd: cmd, exited: make(chan struct{})}
	a.mu.Lock()
	a.engine = e
	a.mu.Unlock()
	go func() {
		e.err = cmd.Wait()
		close(e.exited)
	}()

	for ready := false; !ready; {
		select {
		case <-e.exited:
			a.fail("AI 엔진이 꺼졌습니다. 다른 프로그램을 닫아 메모리를 비우거나 더 작은 모델을 골라 주세요.", fmt.Errorf("시작 중 종료: %v", e.err))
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
		<-e.exited
		if !e.stopping.Load() {
			a.fail("AI 엔진이 갑자기 꺼졌습니다. 다시 시도를 눌러 주세요.", fmt.Errorf("종료: %v", e.err))
		}
	}()
}

// stopEngine 은 엔진을 끄고, 메모리를 다 돌려줄 때까지 기다립니다.
func (a *app) stopEngine() {
	a.mu.Lock()
	e := a.engine
	a.engine = nil
	a.mu.Unlock()
	if e == nil {
		return
	}
	e.stopping.Store(true)
	e.cmd.Process.Kill()
	<-e.exited
}

type turn struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

// 많이 압축한 Qwen4 는 한국어 답의 절반쯤에 중국어 단어를 섞어서, 엔진이 한자를 고르지 못하게 막습니다.
const noHanja = `root ::= [^\u3400-\u9FFF\uF900-\uFAFF]*`

var hanjaWords = regexp.MustCompile(`(?i)\p{Han}|[\x{3040}-\x{30FF}]|한자|한문|중국|일본|대만|홍콩|사자성어|고사성어|chinese|japanese|hanja|kanji`)

// wantsHanja 는 한자가 필요한 대화인지 봅니다. 앞에서 한 번 물었으면 이어지는 질문에도 풀어 둡니다.
func wantsHanja(messages []turn) bool {
	for _, m := range messages {
		if m.Role == "user" && hanjaWords.MatchString(m.Content) {
			return true
		}
	}
	return false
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
	ready, m := a.phase == "ready", a.model
	a.mu.Unlock()
	if !ready {
		http.Error(w, "AI 가 아직 준비되지 않았습니다", http.StatusServiceUnavailable)
		return
	}
	system := turn{"system", strings.NewReplacer("{name}", in.Name, "{self}", m.self).Replace(strings.TrimSpace(prompt))}
	if !m.lora {
		// 4B 는 추가 학습으로 답이 짧아졌고, 나머지는 말로 부탁합니다
		system.Content += " 인사말이나 같은 결론의 반복 없이 바로 본론부터 답하고, 자세히 알려 달라고 하지 않으면 짧게 답해."
	}
	messages, err := a.fit(r.Context(), system, in.Messages, m.tokens/2)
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
	if !wantsHanja(in.Messages) {
		body["grammar"] = noHanja
	}
	if in.Think {
		body["temperature"], body["top_p"] = 1.0, 0.95
		body["max_tokens"] = m.tokens / 2
		// 추가 학습은 짧은 답변 위주라 추론까지 짧아집니다. 깊게 생각할 때는 기반 모델 그대로 씁니다
		if m.lora {
			body["lora"] = []map[string]any{{"id": 0, "scale": 0}}
		}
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

// fit 은 대화가 limit 토큰을 넘으면 오래된 것부터 뺍니다. 나머지 절반은 답을 쓸 자리입니다.
func (a *app) fit(ctx context.Context, system turn, history []turn, limit int) ([]turn, error) {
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
		if len(out.Tokens)+10*len(messages) <= limit {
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
