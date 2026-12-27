# SPDX-License-Identifier: Apache-2.0
"""학습한 LoRA 를 기반 모델에 합쳐 하나의 모델 폴더로 만들고 라이선스 파일도 함께 넣습니다."""

import argparse
import shutil
from pathlib import Path

import torch
from peft import PeftModel
from transformers import AutoModelForImageTextToText, AutoProcessor, AutoTokenizer

from config import BASE_MODEL

HERE = Path(__file__).parent


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--base", default=BASE_MODEL)
    p.add_argument("--lora", default="outputs/lora")
    p.add_argument("--out", default="outputs/merged")
    p.add_argument("--no-processor", action="store_true", help="이미지 프로세서가 없는 모델일 때")
    args = p.parse_args()

    # 4비트로 학습했더라도 합칠 때는 원본 정밀도로 불러와야 품질이 유지됩니다
    device_map = {"": 0} if torch.cuda.is_available() else None
    base = AutoModelForImageTextToText.from_pretrained(args.base, dtype=torch.bfloat16, device_map=device_map)
    model = PeftModel.from_pretrained(base, args.lora).merge_and_unload()
    model.config.use_cache = True
    model.save_pretrained(args.out)
    loader = AutoTokenizer if args.no_processor else AutoProcessor
    loader.from_pretrained(args.base).save_pretrained(args.out)

    out = Path(args.out)
    for name in ("LICENSE", "NOTICE", "THIRD_PARTY_LICENSES.md"):
        shutil.copy(HERE / name, out / name)
    shutil.copy(HERE / "MODEL_CARD.md", out / "README.md")
    print(f"합치기 완료: {out}")


if __name__ == "__main__":
    main()
