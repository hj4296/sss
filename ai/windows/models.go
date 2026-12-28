// SPDX-License-Identifier: Apache-2.0

package main

import (
	"encoding/binary"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

// model 은 고를 수 있는 AI 모델입니다. 주소는 버전을 고정하고, 받은 뒤 해시를 확인합니다.
type model struct {
	id     string
	title  string
	about  string  // 고르는 화면의 설명
	needs  string  // 필요한 사양
	self   string  // 시스템 프롬프트에 들어가는 자기소개
	files  []file  // 엔진에는 첫 파일만 알려 주면 나머지는 같은 폴더에서 찾습니다
	ram    float64 // 그래픽 메모리 8GB 를 채우고도 필요한 램(GB). 0 이면 확인하지 않습니다
	lora   bool    // moa-lora.gguf (Qwen3.5-4B 용 추가 학습)를 붙일지
	tokens int     // 한 대화에서 기억하는 길이
}

type file struct {
	name string
	url  string
	hash string
	size int64
}

func (m *model) size() (total int64) {
	for _, f := range m.files {
		total += f.size
	}
	return total
}

const huggingFace = "https://huggingface.co/"

var models = []*model{
	{
		id: "4b", title: "4B · 빠름", self: "Qwen3.5-4B를 기반으로 추가 학습한 모델",
		about: "가볍고 빨라요. 말투와 짧은 답변을 따로 학습시킨 모델이에요.",
		needs: "램 8GB 이상. 그래픽카드가 없어도 돼요.",
		files: []file{{
			name: "Qwen3.5-4B-Q4_K_M.gguf",
			url:  huggingFace + "ggml-org/Qwen3.5-4B-GGUF/resolve/8d43d974efc48399cb58957ad49c8b26bf5a109c/Qwen3.5-4B-Q4_K_M.gguf",
			hash: "217002fa8008ef4fc6d548353a3aebef055a96e6ff8e0e2c0953ef8254a89c14",
			size: 3032091584,
		}},
		lora: true, tokens: 16384,
	},
	{
		id: "9b", title: "9B · 균형", self: "Alibaba Cloud의 Qwen 팀이 공개한 Qwen3.5-9B 모델",
		about: "4B보다 똑똑해요. 그래픽 메모리 8GB에 거의 다 올라가서 빨라요.",
		needs: "그래픽 메모리 8GB, 또는 램 16GB.",
		files: []file{{
			name: "Qwen3.5-9B-Q4_K_M.gguf",
			url:  huggingFace + "unsloth/Qwen3.5-9B-GGUF/resolve/3885219b6810b007914f3a7950a8d1b469d598a5/Qwen3.5-9B-Q4_K_M.gguf",
			hash: "03b74727a860a56338e042c4420bb3f04b2fec5734175f4cb9fa853daf52b7e8",
			size: 5680522464,
		}},
		tokens: 16384,
	},
	{
		// 전문가(MoE) 모델이라 한 번에 3B 만큼만 계산합니다. 13.7GB 를 그래픽 메모리와 램에 나눠 담습니다.
		// 더 큰 파일(Q3_K_S 15.4GB 이상)은 그래픽 메모리 8GB + 램 16GB 에서 윈도우가 쓸 자리가 남지 않습니다.
		id: "35b", title: "35B · Qwen3.6", self: "Alibaba Cloud의 Qwen 팀이 공개한 Qwen3.6-35B-A3B 모델",
		about: "9B보다 똑똑해요. 그래픽카드와 램에 나눠 올려서 써요. 쓸 때는 게임이나 크롬 창을 닫아 주세요.",
		needs: "그래픽 메모리 8GB와 램 16GB 이상 (RTX 4060 + 16GB에 맞춘 설정), SSD.",
		files: []file{{
			name: "Qwen3.6-35B-A3B-UD-IQ3_S.gguf",
			url:  huggingFace + "unsloth/Qwen3.6-35B-A3B-GGUF/resolve/a483e9e6cbd595906af30beda3187c2663a1118c/Qwen3.6-35B-A3B-UD-IQ3_S.gguf",
			hash: "66a3ca888ce13482b40c333db2432c0ebde3a7b13754fc29f0c6f5e89703ec66",
			size: 13676723168,
		}},
		ram: 9, tokens: 32768,
	},
	{
		// 둘째 파일은 11.5GB 짜리 n-gram 사전(PLE)입니다. 엔진이 SSD 에 둔 채 필요한 줄만 읽어서
		// 램을 거의 쓰지 않습니다 (--lazy-mode 기본값 auto). 메모리에는 첫 파일만 올라갑니다.
		// 1GB 큰 IQ2_M 은 램 16GB 인 시험 컴퓨터(그래픽카드 없음)에서 파일을 계속 다시 읽어 초당 0.2 토큰까지 느려졌습니다.
		id: "qwen4", title: "35B · Qwen4 (최신)", self: "Alibaba Cloud의 Qwen 팀이 공개한 Qwen4-35B-A3B 모델",
		about: "2026년 12월에 나온 가장 새로운 모델이에요. 그래픽카드와 램, SSD에 나눠 올려서 써요. 쓸 때는 게임이나 크롬 창을 닫아 주세요.",
		needs: "그래픽 메모리 8GB와 램 16GB 이상 (RTX 4060 + 16GB에 맞춘 설정), SSD에 빈 공간 27GB.",
		files: []file{{
			name: "Qwen4-35B-A3B-UD-IQ2_S-00001-of-00002.gguf",
			url:  huggingFace + "unsloth/Qwen4-35B-A3B-GGUF/resolve/3260a77d6f04ad2a5b227b1915b6a1d148140fad/UD-IQ2_S/Qwen4-35B-A3B-UD-IQ2_S-00001-of-00002.gguf",
			hash: "b3564a9210e118b22a3062d741ab28a8e1038f6a94ae9b8e0ae3217cb368f8c4",
			size: 14020075616,
		}, {
			name: "Qwen4-35B-A3B-UD-IQ2_S-00002-of-00002.gguf",
			url:  huggingFace + "unsloth/Qwen4-35B-A3B-GGUF/resolve/3260a77d6f04ad2a5b227b1915b6a1d148140fad/UD-IQ2_S/Qwen4-35B-A3B-UD-IQ2_S-00002-of-00002.gguf",
			hash: "419b93856e79a6f2338160d98d3b6b75042c57786af92c3010405b7b808dc4b4",
			size: 11520258240,
		}},
		ram: 9, tokens: 16384, // 32768 로 늘리면 램을 0.4GB 더 씁니다
	},
}

func findModel(id string) *model {
	for _, m := range models {
		if m.id == id {
			return m
		}
	}
	return nil
}

func (a *app) path(f file) string { return filepath.Join(a.data, f.name) }

func (a *app) hasFile(f file) bool {
	info, err := os.Stat(a.path(f))
	return err == nil && info.Size() == f.size
}

func (a *app) has(m *model) bool {
	for _, f := range m.files {
		if !a.hasFile(f) {
			return false
		}
	}
	return true
}

// got 은 지금까지 받은 크기입니다.
func (a *app) got(m *model) (total int64) {
	for _, f := range m.files {
		if a.hasFile(f) {
			total += f.size
		} else if info, err := os.Stat(a.path(f) + ".part"); err == nil {
			total += info.Size()
		}
	}
	return total
}

func (a *app) choiceFile() string { return filepath.Join(a.data, "model.txt") }

// savedModel 은 지난번에 쓰던 모델입니다. 모델이 하나뿐이던 이전 버전에서 넘어왔으면 4B 입니다.
func (a *app) savedModel() *model {
	text, _ := os.ReadFile(a.choiceFile())
	if m := findModel(strings.TrimSpace(string(text))); m != nil {
		return m
	}
	return models[0]
}

// engineArgs 는 모델에 맞는 엔진 설정입니다.
//
// 그래픽 메모리에 얼마나 올릴지는 적지 않습니다. 엔진이 켜질 때 비어 있는 그래픽 메모리를 재서
// 1GB 를 남기고 채웁니다. 35B 에서는 자주 쓰는 부분을 그래픽카드에, 나머지 전문가를 램에 둡니다.
func (a *app) engineArgs(m *model, port int) []string {
	args := []string{
		"-m", a.path(m.files[0]), "--host", "127.0.0.1", "--port", fmt.Sprint(port),
		"-c", fmt.Sprint(m.tokens), "-np", "1", "--jinja", "--no-webui",
		// 지난 대화를 램에 기억해 두는 기능의 기본 한도가 8GB 라서 줄입니다
		"--cache-ram", "512", "--ctx-checkpoints", "4",
	}
	if m.lora {
		args = append(args, "--lora", filepath.Join(a.dir, "moa-lora.gguf"))
	}
	return append(args, cpuArgs(cpuCores())...)
}

// core 는 CPU 코어 하나입니다. class 가 클수록 빠른 코어입니다.
type core struct {
	class byte
	mask  uint64 // 이 코어가 맡는 논리 프로세서
}

// parseCores 는 GetLogicalProcessorInformationEx(RelationProcessorCore) 의 결과를 읽습니다.
//
//	0 Relationship u32 · 4 Size u32 · 8 Flags u8 · 9 EfficiencyClass u8 · 30 GroupCount u16 · 32 Mask u64
func parseCores(data []byte) []core {
	var cores []core
	for len(data) >= 48 {
		size := int(binary.LittleEndian.Uint32(data[4:]))
		if size < 48 || size > len(data) {
			return nil
		}
		if binary.LittleEndian.Uint16(data[40:]) != 0 {
			return nil // 논리 프로세서가 64개를 넘는 컴퓨터는 엔진 기본값에 맡깁니다
		}
		cores = append(cores, core{class: data[9], mask: binary.LittleEndian.Uint64(data[32:])})
		data = data[size:]
	}
	return cores
}

// cpuArgs 는 빠른 코어(P)와 느린 코어(E)가 섞인 인텔 12세대 이후 CPU 에서 빠른 코어만 쓰게 합니다.
// 느린 코어가 섞이면 빠른 코어가 매번 기다리게 됩니다. i5-13400F 는 P 코어 6개를 씁니다.
func cpuArgs(cores []core) []string {
	var top byte
	mixed := false
	for i, c := range cores {
		mixed = mixed || (i > 0 && c.class != cores[0].class)
		top = max(top, c.class)
	}
	if !mixed {
		return nil // 엔진 기본값: 물리 코어 수
	}
	var count int
	var mask uint64
	for _, c := range cores {
		if c.class == top {
			count++
			mask |= c.mask
		}
	}
	if count < 4 {
		return nil // 빠른 코어가 두어 개뿐인 저전력 노트북은 모두 쓰는 편이 낫습니다
	}
	return []string{"--threads", fmt.Sprint(count), "--cpu-mask", fmt.Sprintf("%x", mask)}
}
