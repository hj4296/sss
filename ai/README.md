# Moa-4B

오픈 모델 **Qwen3.5-4B** (Apache-2.0)를 추가 학습해서 코딩과 여러 용도로 쓰는 내 AI 를 만드는 코드입니다.
같은 저장소에 있는 웹사이트와는 관계없는 독립 프로젝트입니다.

## 윈도우 프로그램으로 쓰기 (추천)

1. [Moa-windows.zip 받기](https://github.com/hj4296/sss/raw/claude/vigilant-thompson-qyc4y3/ai/download/Moa-windows.zip) (약 81MB) → 원하는 폴더에 **모두 압축 풀기**
2. `Moa.exe` 더블클릭. "Windows의 PC 보호" 창이 뜨면 **추가 정보 → 실행** 을 누릅니다. 개인이 만든 프로그램이라 서명이 없어서 나오는 안내입니다.
3. 모델을 하나 골라 받습니다. 그 뒤로는 인터넷 없이, 비용 없이 씁니다. 입력칸 아래의 모델 이름을 눌러 언제든 바꿀 수 있습니다.

| 모델 | 크기 | 필요한 사양 | |
|---|---|---|---|
| 4B (Qwen3.5-4B 추가 학습) | 3.0GB | 램 8GB | 가볍고 빠름. 그래픽카드 없어도 됨 |
| 9B (Qwen3.5-9B) | 5.7GB | 그래픽 메모리 8GB 또는 램 16GB | 균형 |
| 35B (Qwen3.6-35B-A3B) | 13.7GB | 그래픽 메모리 8GB + 램 16GB, SSD | RTX 4060 + 램 16GB + i5-13400F 에 맞춘 설정 |
| 35B (Qwen4-35B-A3B) | 25.5GB | 위와 같음 | 가장 새로운 모델. 11.5GB 는 SSD 에 둔 채 읽는 사전이라 메모리를 차지하지 않음 |

`tests/eval.py` 의 24문제를 온도 0 으로 한 번씩 풀린 결과입니다. 문제가 적어서 대략적인 참고용입니다.

| 모델 | 코딩 | 계산 | 일반 | 평균 답변 길이 |
|---|---|---|---|---|
| 4B | 8/8 | 9/10 | 6/6 | 198자 |
| 9B | 7/8 | 10/10 | 6/6 | 893자 |
| 35B (Qwen3.6) | 8/8 | 10/10 | 6/6 | 689자 |
| 35B (Qwen4) | 8/8 | 10/10 | 6/6 | 668자 |

윈도우 10/11 64비트가 필요합니다. 그래픽카드가 있으면 자동으로 사용하고, 비어 있는 그래픽 메모리에 맞춰 알아서 나눠 올립니다.
35B 는 메모리를 거의 다 쓰므로 게임이나 크롬을 닫고 쓰세요. 모델과 엔진 설정은 `windows/models.go` 에 있습니다.

## 설치 없이 써 보기: Colab

[Colab 에서 열기](https://colab.research.google.com/github/hj4296/sss/blob/claude/vigilant-thompson-qyc4y3/ai/try.ipynb) → T4 GPU 선택 → ▶ 버튼

## 직접 학습하기: Google Colab

1. 이 `ai` 폴더를 `ai.zip` 으로 압축합니다.
2. [Colab](https://colab.research.google.com) 에서 `colab.ipynb` 를 열고 T4 GPU 를 고릅니다.
3. 셀을 위에서부터 실행하면 마지막에 GGUF 파일이 내려받아집니다. LM Studio 나 Ollama 에서 열 수 있습니다.

## 내 컴퓨터에서

```bash
pip install -r requirements.txt
python train.py --4bit     # VRAM 이 24GB 이상이면 --4bit 를 빼도 됩니다
python merge.py
python chat.py
```

학습 없이 기반 모델과 바로 대화하려면 `python chat.py --model Qwen/Qwen3.5-4B` 를 실행하세요.

## 내 데이터로 학습하기

한 줄에 대화 하나씩 JSONL 로 적습니다.

```json
{"messages": [{"role": "user", "content": "질문"}, {"role": "assistant", "content": "원하는 답변"}]}
```

```bash
python train.py --4bit --data data/seed.jsonl data/my.jsonl
```

남의 데이터를 쓸 때는 라이선스를 확인하고 `THIRD_PARTY_LICENSES.md` 에 적어 주세요.

## 학습 결과를 윈도우 프로그램에 넣기

llama.cpp 저장소의 `convert_lora_to_gguf.py` 로 변환한 뒤 묶습니다.

```bash
python llama.cpp/convert_lora_to_gguf.py --base-model-id Qwen/Qwen3.5-4B --outtype f16 --outfile windows/moa-lora.gguf outputs/lora
python windows/build.py
```

## 파일

| 파일 | 하는 일 |
|---|---|
| `config.py` | AI 이름(기본값 "모아"), 기반 모델, 성격. 이름은 다시 학습하지 않고 바꿀 수 있습니다 |
| `data/seed.jsonl` | 직접 쓴 학습 대화 49개 |
| `train.py` → `merge.py` → `chat.py` | 학습 → 합치기 → 대화 |
| `web.py`, `try.ipynb` | 브라우저 채팅창 |
| `windows/` | 윈도우 프로그램 소스 (Go). `python windows/build.py` 로 zip 을 만듭니다 |
| `download/Moa-windows.zip` | 완성된 윈도우 프로그램 |
| `adapter/` | 학습 결과(LoRA) |
| `space/`, `make_space.py` | 허깅페이스 Space(별도 사이트)로 올릴 파일 |
| `tests/eval.py` | 코딩·계산·일반 24문제 간이 점검 |
| `tests/smoke_test.py` | 초소형 모델로 전체 과정 점검 (GPU·인터넷 불필요) |
| `LICENSE`, `NOTICE`, `THIRD_PARTY_LICENSES.md` | 라이선스와 출처 |

## 라이선스

Apache-2.0. 출처와 재배포 규칙은 [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) 를 보세요.
