# SPDX-License-Identifier: Apache-2.0
"""브라우저 채팅창을 띄웁니다.

    python web.py           # 내 컴퓨터에서만 열리는 주소
    python web.py --share   # 다른 기기에서도 열리는 임시 주소 (Colab 용)
"""

import argparse

import gradio as gr

from config import MODEL_NAME
from model_utils import load, stream


def as_text(content):
    """Gradio 버전에 따라 content 가 문자열이거나 조각 목록이라 문자열로 맞춥니다."""
    if isinstance(content, str):
        return content
    return "".join(part.get("text", "") for part in content if isinstance(part, dict))


def build_ui(answer):
    """answer(대화 목록) 은 지금까지의 답을 계속 내보내는 함수입니다."""

    def reply(message, history):
        turns = [{"role": m["role"], "content": as_text(m["content"])} for m in history]
        yield from answer([*turns, {"role": "user", "content": message}])

    return gr.ChatInterface(
        reply,
        title=MODEL_NAME,
        description="Qwen3.5-4B (Apache-2.0, © 2026 Alibaba Cloud) 를 추가 학습한 모델입니다. 틀린 답을 할 수 있어요.",
        examples=["너는 누구야?", "파이썬으로 숫자 맞히기 게임 짜줘", "재귀함수를 쉽게 설명해줘", "여행 계획 짜는 거 도와줘"],
        cache_examples=False,
        api_name="chat",
    )


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--model")
    p.add_argument("--lora")
    p.add_argument("--port", type=int, default=7860)
    p.add_argument("--share", action="store_true")
    args = p.parse_args()

    print("모델을 불러오는 중입니다. 처음에는 약 9GB 를 내려받습니다.", flush=True)
    tokenizer, model = load(args.model, args.lora)

    build_ui(lambda history: stream(tokenizer, model, history)).launch(server_port=args.port, share=args.share)


if __name__ == "__main__":
    main()
