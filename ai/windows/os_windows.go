// SPDX-License-Identifier: Apache-2.0

package main

import (
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"unsafe"

	"golang.org/x/sys/windows"
)

const engineName = "llama-server.exe"

func diskFree(dir string) (int64, error) {
	path, err := windows.UTF16PtrFromString(dir)
	if err != nil {
		return 0, err
	}
	var free uint64
	err = windows.GetDiskFreeSpaceEx(path, &free, nil, nil)
	return int64(free), err
}

// stayAwake 는 윈도우가 절전으로 들어가기까지의 시간을 처음부터 다시 세게 합니다.
func stayAwake() {
	const systemRequired = 1
	windows.NewLazySystemDLL("kernel32.dll").NewProc("SetThreadExecutionState").Call(systemRequired)
}

// freeRAM 은 지금 비어 있는 램(GB)입니다. 알 수 없으면 0 입니다.
func freeRAM() float64 {
	var info struct {
		length, load                                                          uint32
		total, avail, totalPage, availPage, totalVirtual, availVirtual, extra uint64
	}
	info.length = uint32(unsafe.Sizeof(info))
	if ok, _, err := windows.NewLazySystemDLL("kernel32.dll").NewProc("GlobalMemoryStatusEx").Call(uintptr(unsafe.Pointer(&info))); ok == 0 {
		log.Println("램 확인 실패:", err)
		return 0
	}
	return float64(info.avail) / 1e9
}

// cpuCores 는 윈도우에 CPU 코어 구성을 물어봅니다. 알 수 없으면 비어 있습니다.
func cpuCores() []core {
	const relationProcessorCore = 0
	call := windows.NewLazySystemDLL("kernel32.dll").NewProc("GetLogicalProcessorInformationEx")
	var size uint32
	call.Call(relationProcessorCore, 0, uintptr(unsafe.Pointer(&size)))
	if size == 0 {
		return nil
	}
	data := make([]byte, size)
	if ok, _, err := call.Call(relationProcessorCore, uintptr(unsafe.Pointer(&data[0])), uintptr(unsafe.Pointer(&size))); ok == 0 {
		log.Println("CPU 확인 실패:", err)
		return nil
	}
	return parseCores(data[:size])
}

// startHidden 은 검은 콘솔 창 없이 실행하고, 이 프로그램이 어떻게 꺼지든 엔진도 함께 꺼지게 묶습니다.
func startHidden(cmd *exec.Cmd) error {
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: windows.CREATE_NO_WINDOW}
	if err := cmd.Start(); err != nil {
		return err
	}
	job, err := windows.CreateJobObject(nil, nil)
	if err != nil {
		return nil // 묶지 못해도 정상 종료 때는 stopEngine 이 끕니다
	}
	info := windows.JOBOBJECT_EXTENDED_LIMIT_INFORMATION{}
	info.BasicLimitInformation.LimitFlags = windows.JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
	windows.SetInformationJobObject(job, windows.JobObjectExtendedLimitInformation,
		uintptr(unsafe.Pointer(&info)), uint32(unsafe.Sizeof(info)))
	if process, err := windows.OpenProcess(windows.PROCESS_SET_QUOTA|windows.PROCESS_TERMINATE, false, uint32(cmd.Process.Pid)); err == nil {
		windows.AssignProcessToJobObject(job, process)
		windows.CloseHandle(process)
	}
	return nil // job 핸들은 프로그램이 끝날 때 윈도우가 닫습니다
}

// runtimeReady 는 엔진에 필요한 Visual C++ 런타임이 깔려 있고 충분히 새것인지 봅니다.
// 14.40 보다 오래된 msvcp140.dll 에서는 새 컴파일러로 만든 엔진이 멈추거나 꺼질 수 있습니다.
func runtimeReady() bool {
	system, err := windows.GetSystemDirectory()
	if err != nil {
		return true
	}
	for _, name := range []string{"vcruntime140.dll", "vcruntime140_1.dll"} {
		if _, err := os.Stat(filepath.Join(system, name)); err != nil {
			return false
		}
	}
	major, minor, err := fileVersion(filepath.Join(system, "msvcp140.dll"))
	if err != nil {
		log.Println("런타임 버전 확인 실패:", err)
		return false
	}
	log.Printf("Visual C++ 런타임 %d.%d", major, minor)
	return major > 14 || (major == 14 && minor >= 40)
}

func fileVersion(path string) (major, minor uint32, err error) {
	size, err := windows.GetFileVersionInfoSize(path, nil)
	if err != nil {
		return 0, 0, err
	}
	data := make([]byte, size)
	if err := windows.GetFileVersionInfo(path, 0, size, unsafe.Pointer(&data[0])); err != nil {
		return 0, 0, err
	}
	var info *windows.VS_FIXEDFILEINFO
	length := uint32(unsafe.Sizeof(*info))
	if err := windows.VerQueryValue(unsafe.Pointer(&data[0]), `\`, unsafe.Pointer(&info), &length); err != nil {
		return 0, 0, err
	}
	return info.FileVersionMS >> 16, info.FileVersionMS & 0xffff, nil
}

// runInstaller 는 마이크로소프트가 서명한 파일인지 확인한 뒤 설치합니다. 관리자 확인 창이 한 번 뜹니다.
func runInstaller(path string) error {
	script := `$ErrorActionPreference='Stop'
$s = Get-AuthenticodeSignature -LiteralPath $env:MOA_INSTALLER
if ($s.Status -ne 'Valid' -or $s.SignerCertificate.Subject -notmatch 'O=Microsoft Corporation') { exit 90 }
$p = Start-Process -FilePath $env:MOA_INSTALLER -ArgumentList '/install','/passive','/norestart' -Verb RunAs -Wait -PassThru
exit $p.ExitCode`
	cmd := exec.Command("powershell.exe", "-NoProfile", "-NonInteractive", "-Command", script)
	cmd.Env = append(os.Environ(), "MOA_INSTALLER="+path)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: windows.CREATE_NO_WINDOW}
	return cmd.Run()
}

// openWindow 는 주소창이 없는 앱 모양 창으로 엽니다. 엣지나 크롬이 없으면 기본 브라우저를 씁니다.
func openWindow(url string) {
	for _, env := range []string{"ProgramFiles(x86)", "ProgramFiles", "LocalAppData"} {
		for _, path := range []string{`Microsoft\Edge\Application\msedge.exe`, `Google\Chrome\Application\chrome.exe`} {
			exe := filepath.Join(os.Getenv(env), path)
			if _, err := os.Stat(exe); err != nil {
				continue
			}
			profile := filepath.Join(dataDir(), "window")
			if exec.Command(exe, "--app="+url, "--user-data-dir="+profile, "--window-size=1080,760",
				"--no-first-run", "--no-default-browser-check", "--disable-background-mode").Start() == nil {
				return
			}
		}
	}
	exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start()
}

func showError(text string) {
	message, _ := windows.UTF16PtrFromString(text)
	title, _ := windows.UTF16PtrFromString("모아")
	windows.MessageBox(0, message, title, windows.MB_OK|windows.MB_ICONERROR)
}
