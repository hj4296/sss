---
license: apache-2.0
base_model: Qwen/Qwen3.5-4B
language: [ko, en]
pipeline_tag: image-text-to-text
---

# PixelForge-AI-4B

[Qwen3.5-4B](https://huggingface.co/Qwen/Qwen3.5-4B) 를 LoRA 로 추가 학습한 한국어·영어 AI 비서입니다.

- **용도**: 코딩, 글쓰기, 번역, 공부, 일상 질문
- **크기**: 언어 모델 약 40억 파라미터
- **라이선스**: Apache-2.0 (`LICENSE`, `NOTICE` 참고)
- **바꾼 점**: 언어 모델 가중치만 학습했고 이미지 인코더는 원본과 같습니다.

## 한계

- 추가 학습 데이터는 대화 36개입니다. 이름과 말투를 맞추는 용도이고, 지능과 코딩 실력은 기반 모델에서 옵니다.
- 기반 모델과 비교한 성능 평가는 아직 하지 않았습니다.
- 사실과 다른 답을 할 수 있습니다. 의료·법률·금융처럼 중요한 내용은 꼭 따로 확인하세요.
- 실시간 정보를 알지 못합니다.

Qwen 이나 Alibaba Cloud 의 공식 제품이 아닙니다.
