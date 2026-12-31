// SPDX-License-Identifier: Apache-2.0

package main

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/binary"
	"encoding/hex"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"
)

func fakeModel(t *testing.T, handler func(data []byte) http.HandlerFunc) (*app, []byte) {
	data := bytes.Repeat([]byte("0123456789abcdef"), 200_000)
	sum := sha256.Sum256(data)
	server := httptest.NewServer(handler(data))
	t.Cleanup(server.Close)
	m := &model{id: "t", files: []file{{name: "t.gguf", url: server.URL, hash: hex.EncodeToString(sum[:]), size: int64(len(data))}}}
	return &app{data: t.TempDir(), addr: "127.0.0.1:17860", model: m}, data
}

func serveAll(data []byte) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		http.ServeContent(w, r, "m", time.Time{}, bytes.NewReader(data))
	}
}

func checkSaved(t *testing.T, a *app, want []byte) {
	t.Helper()
	got, err := os.ReadFile(a.path(a.model.files[0]))
	if err != nil || !bytes.Equal(got, want) {
		t.Fatalf("받은 파일이 다릅니다: %v", err)
	}
	if !a.has(a.model) {
		t.Fatal("has 가 false 입니다")
	}
}

func TestDownloadResumesAfterDrop(t *testing.T) {
	requests := 0
	var ranges []string
	a, data := fakeModel(t, func(data []byte) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			requests++
			ranges = append(ranges, r.Header.Get("Range"))
			if requests == 1 { // 절반만 보내고 끊기
				w.Header().Set("Content-Length", "3200000")
				w.Write(data[:len(data)/2])
				panic(http.ErrAbortHandler)
			}
			serveAll(data)(w, r)
		}
	})
	if err := a.download(context.Background()); err != nil {
		t.Fatal(err)
	}
	checkSaved(t, a, data)
	if requests != 2 || !strings.HasPrefix(ranges[1], "bytes=") {
		t.Fatalf("이어받지 않았습니다: %v", ranges)
	}
}

func TestDownloadWhenServerIgnoresRange(t *testing.T) {
	a, data := fakeModel(t, func(data []byte) http.HandlerFunc {
		return func(w http.ResponseWriter, _ *http.Request) { w.Write(data) }
	})
	os.WriteFile(a.path(a.model.files[0])+".part", []byte("앞부분"), 0o644)
	if err := a.download(context.Background()); err != nil {
		t.Fatal(err)
	}
	checkSaved(t, a, data)
}

func TestDamagedDownloadIsRejected(t *testing.T) {
	a, _ := fakeModel(t, func(data []byte) http.HandlerFunc {
		bad := bytes.Clone(data)
		bad[100] ^= 1
		return serveAll(bad)
	})
	if a.download(context.Background()) == nil {
		t.Fatal("손상된 파일을 받아들였습니다")
	}
	if a.has(a.model) {
		t.Fatal("손상된 파일이 남았습니다")
	}
}

func TestOnlyLocal(t *testing.T) {
	a := &app{addr: "127.0.0.1:17860"}
	h := a.onlyLocal(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {}))
	for _, c := range []struct {
		host, origin, kind string
		want               int
	}{
		{"127.0.0.1:17860", "http://127.0.0.1:17860", "application/json", 200},
		{"evil.example:17860", "", "application/json", 403},
		{"127.0.0.1:17860", "https://evil.example", "application/json", 403},
		{"127.0.0.1:17860", "", "text/plain", 415},
	} {
		r := httptest.NewRequest("POST", "/api/chat", strings.NewReader("{}"))
		r.Host = c.host
		r.Header.Set("Content-Type", c.kind)
		if c.origin != "" {
			r.Header.Set("Origin", c.origin)
		}
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != c.want {
			t.Errorf("%+v → %d", c, w.Code)
		}
	}
}

func TestCancelKeepsPart(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	a, data := fakeModel(t, func(data []byte) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Length", "3200000")
			w.Write(data[:len(data)/2])
			w.(http.Flusher).Flush()
			time.Sleep(200 * time.Millisecond)
			cancel()
			<-r.Context().Done()
		}
	})
	start := time.Now()
	if err := a.download(ctx); !errors.Is(err, context.Canceled) {
		t.Fatalf("취소가 아닌 오류: %v", err)
	}
	if time.Since(start) > 3*time.Second {
		t.Fatal("취소한 뒤에도 다시 연결했습니다")
	}
	if got := a.got(a.model); got == 0 || got > int64(len(data)/2) {
		t.Fatalf("받은 부분이 남지 않았습니다: %d", got)
	}
}

func TestNotEnoughDisk(t *testing.T) {
	a := &app{data: t.TempDir(), model: &model{files: []file{{name: "t", size: 1 << 60}}}}
	var full noSpace
	if err := a.download(context.Background()); !errors.As(err, &full) {
		t.Fatalf("저장 공간 오류가 아닙니다: %v", err)
	}
}

func TestModels(t *testing.T) {
	names := map[string]bool{}
	for _, m := range models {
		if len(m.files) == 0 || m.tokens == 0 || findModel(m.id) != m {
			t.Errorf("%s 설정이 잘못됐습니다", m.id)
		}
		for _, f := range m.files {
			if len(f.hash) != 64 || f.size == 0 || !strings.HasSuffix(f.url, "/"+f.name) || names[f.name] {
				t.Errorf("%s 설정이 잘못됐습니다", f.name)
			}
			names[f.name] = true
		}
	}
	a := &app{data: t.TempDir()}
	if a.savedModel().id != "4b" {
		t.Error("이전 버전에서 쓰던 모델은 4B 입니다")
	}
	os.WriteFile(a.choiceFile(), []byte("35b"), 0o644)
	if a.savedModel().id != "35b" {
		t.Error("고른 모델을 기억하지 못합니다")
	}
	for _, m := range models {
		if got := strings.Contains(strings.Join(a.engineArgs(m, 1), " "), "--lora"); got != (m.id == "4b") {
			t.Errorf("%s: 추가 학습은 4B 에만 붙어야 합니다", m.id)
		}
	}
}

// i5-13400F: P 코어 6개(스레드 12개) + E 코어 4개
func TestCPUArgs(t *testing.T) {
	var data []byte
	add := func(class byte, mask uint64) {
		b := make([]byte, 48)
		binary.LittleEndian.PutUint32(b[4:], 48)
		b[9] = class
		binary.LittleEndian.PutUint16(b[30:], 1)
		binary.LittleEndian.PutUint64(b[32:], mask)
		data = append(data, b...)
	}
	for i := 0; i < 6; i++ {
		add(1, 3<<(2*i))
	}
	for i := 12; i < 16; i++ {
		add(0, 1<<i)
	}
	if got := strings.Join(cpuArgs(parseCores(data)), " "); got != "--threads 6 --cpu-mask fff" {
		t.Error(got)
	}
	if got := cpuArgs(parseCores(data[:6*48])); got != nil {
		t.Error("코어가 모두 같으면 기본값을 써야 합니다", got)
	}
}

func TestStartIgnoredWhileBusy(t *testing.T) {
	a := &app{data: t.TempDir(), model: models[0], phase: "downloading"}
	w := httptest.NewRecorder()
	a.serveStart(w, httptest.NewRequest("POST", "/api/start", strings.NewReader(`{"model":"35b"}`)))
	if a.model != models[0] || a.phase != "downloading" {
		t.Fatal("받는 중에 모델이 바뀌었습니다")
	}
}

func TestDelete(t *testing.T) {
	a := &app{data: t.TempDir(), model: models[0], phase: "ready"}
	for _, m := range models[:2] {
		os.WriteFile(a.path(m.files[0]), nil, 0o644)
	}
	for i, want := range []int{http.StatusConflict, http.StatusNoContent} {
		w := httptest.NewRecorder()
		a.serveDelete(w, httptest.NewRequest("POST", "/api/delete", strings.NewReader(`{"model":"`+models[i].id+`"}`)))
		if w.Code != want {
			t.Errorf("%s: %d", models[i].id, w.Code)
		}
	}
	if _, err := os.Stat(a.path(models[0].files[0])); err != nil {
		t.Error("쓰는 모델이 지워졌습니다")
	}
	if _, err := os.Stat(a.path(models[1].files[0])); err == nil {
		t.Error("지워지지 않았습니다")
	}
}

func TestDownloadTwoFiles(t *testing.T) {
	var asked []string
	a, data := fakeModel(t, func(data []byte) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			asked = append(asked, r.URL.Path+" "+r.Header.Get("Range"))
			serveAll(data)(w, r)
		}
	})
	first := a.model.files[0]
	second := first
	second.name, second.url = "u.gguf", first.url+"/2"
	a.model.files = []file{first, second}
	os.WriteFile(a.path(first), data, 0o644) // 첫 파일은 지난번에 다 받았고
	os.WriteFile(a.path(second)+".part", data[:1000], 0o644)
	if a.has(a.model) || a.got(a.model) != first.size+1000 {
		t.Fatal("받은 크기가 다릅니다", a.got(a.model))
	}
	if err := a.download(context.Background()); err != nil {
		t.Fatal(err)
	}
	if !a.has(a.model) || a.done.Load() != a.model.size() {
		t.Fatal("덜 받았습니다", a.done.Load())
	}
	if len(asked) != 1 || asked[0] != "/2 bytes=1000-" {
		t.Fatal("둘째 파일만 이어받아야 합니다", asked)
	}
}

func TestWantsHanja(t *testing.T) {
	for text, want := range map[string]bool{
		"오늘 저녁 메뉴 추천해줘": false, "What is a black hole?": false,
		"'안녕'을 중국어로 번역해줘": true, "내 이름을 한자로 써줘": true, "學校가 무슨 뜻이야?": true, "ありがとう 뜻": true,
	} {
		if got := wantsHanja([]turn{{"user", text}}); got != want {
			t.Errorf("%s: %v", text, got)
		}
	}
	if !wantsHanja([]turn{{"user", "사자성어 알려줘"}, {"assistant", "一石二鳥"}, {"user", "하나 더"}}) {
		t.Error("이어지는 질문에도 풀려 있어야 합니다")
	}
	if wantsHanja([]turn{{"user", "안녕"}, {"assistant", "한자"}, {"user", "응"}}) {
		t.Error("AI 의 답만으로 풀리면 안 됩니다")
	}
}

func TestDownloadSurvivesManyDrops(t *testing.T) {
	old := retryWaits
	retryWaits = []time.Duration{0, 0}
	defer func() { retryWaits = old }()
	tries := 0
	a, data := fakeModel(t, func(data []byte) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			tries++
			var from int
			fmt.Sscanf(r.Header.Get("Range"), "bytes=%d-", &from)
			w.Header().Set("Content-Length", strconv.Itoa(len(data)-from))
			if from > 0 {
				w.WriteHeader(http.StatusPartialContent)
			}
			w.Write(data[from:min(from+200_000, len(data))]) // 조금씩만 보내고 끊습니다
		}
	})
	if err := a.download(context.Background()); err != nil {
		t.Fatal(err)
	}
	if got, _ := os.ReadFile(a.path(a.model.files[0])); !bytes.Equal(got, data) || tries < 10 {
		t.Fatal("이어받은 파일이 다릅니다", tries)
	}
}

func TestDownloadProblem(t *testing.T) {
	old := retryWaits
	retryWaits = []time.Duration{0, 0}
	defer func() { retryWaits = old }()
	tries := 0
	a, _ := fakeModel(t, func([]byte) http.HandlerFunc {
		return func(w http.ResponseWriter, _ *http.Request) { tries++; w.WriteHeader(http.StatusForbidden) }
	})
	err := a.download(context.Background())
	if text := downloadProblem(err); tries != 3 || !strings.Contains(text, "403") || !strings.Contains(text, "사이트") {
		t.Error(tries, text)
	}
	a.model.files[0].url = "http://127.0.0.1:1/?secret=1"
	if text := downloadProblem(a.download(context.Background())); !strings.Contains(text, "백신") || strings.Contains(text, "secret") {
		t.Error(text)
	}
	a.data = filepath.Join(a.data, "없는 폴더")
	if text := downloadProblem(a.downloadFile(context.Background(), a.model.files[0])); !strings.Contains(text, "저장하지 못했어요") {
		t.Error(text)
	}
	if text := downloadProblem(fmt.Errorf("%w (abc)", errDamaged)); !strings.Contains(text, "손상") {
		t.Error(text)
	}
}
