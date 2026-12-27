# SPDX-License-Identifier: Apache-2.0
"""허깅페이스 Space(ZeroGPU)용 실행 파일."""

import spaces  # torch 보다 먼저 불러와야 합니다

from model_utils import load, stream
from web import build_ui

# CPU 에서 학습 결과를 합친 뒤 GPU 로 옮깁니다. ZeroGPU 는 시작할 때 옮겨 두는 것을 권장합니다.
tokenizer, model = load(force_cpu=True)
model.to("cuda")


@spaces.GPU(duration=60)
def answer(history):
    yield from stream(tokenizer, model, history)


build_ui(answer).launch()
