// SPDX-License-Identifier: Apache-2.0

//go:build !windows

// 개발·시험용. 배포 대상은 윈도우입니다.
package main

import (
	"fmt"
	"os"
	"os/exec"
)

const engineName = "llama-server"

func startHidden(cmd *exec.Cmd) error { return cmd.Start() }
func openWindow(url string)           { fmt.Println(url) }
func showError(text string)           { fmt.Fprintln(os.Stderr, text) }
