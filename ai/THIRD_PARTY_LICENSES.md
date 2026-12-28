# 사용한 오픈소스와 라이선스

## 모델

| 이름 | 만든 곳 | 라이선스 | 쓰인 방식 |
|---|---|---|---|
| [Qwen3.5-4B](https://huggingface.co/Qwen/Qwen3.5-4B) | Alibaba Cloud Qwen 팀 | Apache-2.0 | 기반 모델. 추가 학습으로 언어 모델 가중치를 수정함 |

## 라이브러리

아래 라이브러리는 코드를 복사해 넣지 않고 `pip` 로 설치해서 씁니다.

| 이름 | 라이선스 | 용도 |
|---|---|---|
| [Transformers](https://github.com/huggingface/transformers) | Apache-2.0 | 모델 구조, 학습, 답변 생성 |
| [PEFT](https://github.com/huggingface/peft) | Apache-2.0 | LoRA |
| [Accelerate](https://github.com/huggingface/accelerate) | Apache-2.0 | 장치 배치 |
| [PyTorch](https://github.com/pytorch/pytorch) | BSD-3-Clause (일부 구성 요소는 다른 허용적 라이선스) | 텐서 연산 |
| [torchvision](https://github.com/pytorch/vision) | BSD-3-Clause | 이미지 전처리 |
| [Pillow](https://github.com/python-pillow/Pillow) | MIT-CMU | 이미지 읽기 |
| [Gradio](https://github.com/gradio-app/gradio) | Apache-2.0 | 브라우저 채팅창 |
| [bitsandbytes](https://github.com/bitsandbytes-foundation/bitsandbytes) | MIT | 4비트 학습 |

## 윈도우 프로그램

아래 구성 요소는 `Moa-windows.zip` 에 들어 있고, 라이선스 원문은 zip 의 `licenses` 폴더에 있습니다.

| 이름 | 라이선스 | 용도 |
|---|---|---|
| [llama.cpp](https://github.com/ggml-org/llama.cpp) b13731 공식 빌드 | MIT | 모델 실행 엔진 |
| [cpp-httplib](https://github.com/yhirose/cpp-httplib), [nlohmann/json](https://github.com/nlohmann/json) | MIT | llama.cpp 에 포함됨 |
| [LLVM OpenMP](https://openmp.llvm.org) | Apache-2.0 WITH LLVM-exception | llama.cpp 에 포함됨 |
| [Go](https://go.dev), golang.org/x/sys | BSD-3-Clause | 프로그램 본체 |

모델 파일은 zip 에 없고, 사용자가 고른 것을 아래 주소에서 받습니다. 4B 가 아닌 모델은 추가 학습 없이 그대로 씁니다.

| 모델 | 원본 | 압축(GGUF) 파일을 만든 곳 | 라이선스 |
|---|---|---|---|
| 4B | [Qwen/Qwen3.5-4B](https://huggingface.co/Qwen/Qwen3.5-4B) | [ggml-org](https://huggingface.co/ggml-org/Qwen3.5-4B-GGUF) | Apache-2.0 |
| 9B | [Qwen/Qwen3.5-9B](https://huggingface.co/Qwen/Qwen3.5-9B) | [unsloth](https://huggingface.co/unsloth/Qwen3.5-9B-GGUF) | Apache-2.0 |
| 35B | [Qwen/Qwen3.6-35B-A3B](https://huggingface.co/Qwen/Qwen3.6-35B-A3B) | [unsloth](https://huggingface.co/unsloth/Qwen3.6-35B-A3B-GGUF) | Apache-2.0 |
| 35B (Qwen4) | [Qwen/Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) | [unsloth](https://huggingface.co/unsloth/Qwen4-35B-A3B-GGUF) | Apache-2.0 |

Visual C++ 런타임이 없는 컴퓨터에서는 마이크로소프트 공식 주소에서 설치 파일을 받습니다. zip 에는 들어 있지 않습니다.

## 학습 데이터

`data/seed.jsonl` 은 이 프로젝트를 위해 새로 작성한 대화이며 Apache-2.0 으로 공개합니다.
AI(Claude)의 도움을 받아 썼고, 외부 데이터셋은 들어 있지 않습니다.

## 다시 배포할 때

1. `LICENSE` 와 `NOTICE` 를 모델과 함께 넣습니다. (`merge.py` 가 자동으로 넣습니다)
2. Qwen3.5-4B 를 수정한 모델이라고 밝힙니다.
3. "Qwen" 이나 "Alibaba" 의 공식 제품처럼 보이게 쓰지 않습니다.
4. 데이터를 추가했다면 그 데이터의 라이선스도 확인해서 이 파일에 적습니다.
