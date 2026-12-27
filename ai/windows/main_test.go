// SPDX-License-Identifier: Apache-2.0

package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"
)

func fakeModel(t *testing.T, handler func(data []byte) http.HandlerFunc) (*app, []byte) {
	data := bytes.Repeat([]byte("0123456789abcdef"), 200_000)
	sum := sha256.Sum256(data)
	server := httptest.NewServer(handler(data))
	t.Cleanup(server.Close)
	size, hash, url := modelSize, modelHash, modelURL
	t.Cleanup(func() { modelSize, modelHash, modelURL = size, hash, url })
	modelSize, modelHash, modelURL = int64(len(data)), hex.EncodeToString(sum[:]), server.URL
	return &app{data: t.TempDir(), addr: "127.0.0.1:17860"}, data
}

func serveAll(data []byte) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		http.ServeContent(w, r, "m", time.Time{}, bytes.NewReader(data))
	}
}

func checkSaved(t *testing.T, a *app, want []byte) {
	t.Helper()
	got, err := os.ReadFile(a.modelPath())
	if err != nil || !bytes.Equal(got, want) {
		t.Fatalf("받은 파일이 다릅니다: %v", err)
	}
	if !a.modelReady() {
		t.Fatal("modelReady 가 false 입니다")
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
	if err := a.download(); err != nil {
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
	os.WriteFile(a.modelPath()+".part", []byte("앞부분"), 0o644)
	if err := a.download(); err != nil {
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
	if a.download() == nil {
		t.Fatal("손상된 파일을 받아들였습니다")
	}
	if a.modelReady() {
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
