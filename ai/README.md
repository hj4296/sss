# PixelForge-AI-4B

오픈 모델 **Qwen3.5-4B** (Apache-2.0)를 추가 학습해서 코딩과 여러 용도로 쓰는 내 AI 를 만드는 코드입니다.
웹사이트 코드와는 따로 돌아가고, 사이트 빌드에 영향을 주지 않습니다.

모델 가중치는 수 GB 라서 저장소에 없습니다. 아래 과정을 돌리면 만들어집니다.

## 가장 쉬운 방법: Google Colab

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

## 파일

| 파일 | 하는 일 |
|---|---|
| `config.py` | 모델 이름, 기반 모델, 성격(시스템 프롬프트) |
| `data/seed.jsonl` | 직접 쓴 학습 대화 36개 |
| `train.py` → `merge.py` → `chat.py` | 학습 → 합치기 → 대화 |
| `tests/smoke_test.py` | 초소형 모델로 전체 과정 점검 (GPU·인터넷 불필요) |
| `LICENSE`, `NOTICE`, `THIRD_PARTY_LICENSES.md` | 라이선스와 출처 |

## 라이선스

Apache-2.0. 출처와 재배포 규칙은 [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) 를 보세요.
