# SPDX-License-Identifier: Apache-2.0
"""터미널에서 모델과 대화합니다. /new 는 새 대화, /exit 는 종료.

    python chat.py                          # 기반 모델 + 저장소에 있는 학습 결과
    python chat.py --model outputs/merged   # 직접 학습해서 합친 모델
    python chat.py --model Qwen/Qwen3.5-4B  # 추가 학습 전 기반 모델
"""

import argparse

from config import MODEL_NAME
from model_utils import load, stream


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--model")
    p.add_argument("--lora")
    p.add_argument("--max-new-tokens", type=int, default=1024)
    p.add_argument("--ask", help="한 번만 묻고 끝내기")
    args = p.parse_args()

    tokenizer, model = load(args.model, args.lora)
    history = []
    print(f"{MODEL_NAME} (Qwen3.5-4B 기반)")
    while True:
        try:
            text = args.ask or input("\n나> ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if text == "/exit":
            break
        if text == "/new":
            history = []
            continue
        if not text:
            continue
        history.append({"role": "user", "content": text})
        print("\nAI> ", end="", flush=True)
        answer = ""
        for partial in stream(tokenizer, model, history, args.max_new_tokens):
            print(partial[len(answer):], end="", flush=True)
            answer = partial
        print()
        history.append({"role": "assistant", "content": answer.strip()})
        if args.ask:
            break


if __name__ == "__main__":
    main()
