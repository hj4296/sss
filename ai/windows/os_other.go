// SPDX-License-Identifier: Apache-2.0

//go:build !windows

// 개발·시험용. 배포 대상은 윈도우입니다.
package main

import (
	"fmt"
	"os"
	"os/exec"
	"strconv"
	"syscall"
)

const engineName = "llama-server"

func startHidden(cmd *exec.Cmd) error { return cmd.Start() }
func runtimeReady() bool              { return os.Getenv("MOA_TEST_NO_RUNTIME") == "" }
func runInstaller(string) error       { return nil }
func openWindow(url string)           { fmt.Println(url) }
func showError(text string)           { fmt.Fprintln(os.Stderr, text) }
func stayAwake()                      {}
func cpuCores() []core                { return nil }

func freeRAM() float64 {
	free, _ := strconv.ParseFloat(os.Getenv("MOA_TEST_FREE_RAM"), 64)
	return free
}

func diskFree(dir string) (int64, error) {
	var info syscall.Statfs_t
	err := syscall.Statfs(dir, &info)
	return int64(info.Bavail) * int64(info.Bsize), err
}
