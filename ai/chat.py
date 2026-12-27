# SPDX-License-Identifier: Apache-2.0
"""터미널에서 모델과 대화합니다. /new 는 새 대화, /exit 는 종료.

    python chat.py                          # 합친 모델
    python chat.py --model Qwen/Qwen3.5-4B  # 추가 학습 전 기반 모델
"""

import argparse

import torch
from transformers import AutoModelForImageTextToText, AutoTokenizer, TextStreamer

from config import MODEL_NAME, SYSTEM_PROMPT
from data_utils import render_prompt


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--model", default="outputs/merged")
    p.add_argument("--max-new-tokens", type=int, default=1024)
    p.add_argument("--ask", help="한 번만 묻고 끝내기")
    args = p.parse_args()

    tokenizer = AutoTokenizer.from_pretrained(args.model)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = AutoModelForImageTextToText.from_pretrained(args.model, dtype=torch.bfloat16).to(device).eval()

    system = {"role": "system", "content": SYSTEM_PROMPT}
    history = [system]
    print(f"{MODEL_NAME} (Qwen3.5-4B 기반)")
    while True:
        try:
            text = args.ask or input("\n나> ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if text == "/exit":
            break
        if text == "/new":
            history = [system]
            continue
        if not text:
            continue
        history.append({"role": "user", "content": text})
        inputs = tokenizer(render_prompt(tokenizer, history), return_tensors="pt", add_special_tokens=False).to(device)
        print("\nAI> ", end="", flush=True)
        with torch.inference_mode():
            output = model.generate(
                **inputs,
                max_new_tokens=args.max_new_tokens,
                do_sample=True,
                temperature=0.7,
                top_p=0.8,
                top_k=20,
                eos_token_id=tokenizer.eos_token_id,
                pad_token_id=tokenizer.pad_token_id,
                streamer=TextStreamer(tokenizer, skip_prompt=True, skip_special_tokens=True),
            )
        answer = tokenizer.decode(output[0, inputs["input_ids"].shape[1]:], skip_special_tokens=True)
        history.append({"role": "assistant", "content": answer.strip()})
        if args.ask:
            break


if __name__ == "__main__":
    main()
