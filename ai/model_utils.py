# SPDX-License-Identifier: Apache-2.0
"""모델 불러오기와 답변 생성. chat.py(터미널)와 web.py(브라우저)가 함께 씁니다."""

from pathlib import Path
from threading import Thread

import torch
from transformers import AutoModelForImageTextToText, AutoTokenizer, TextIteratorStreamer

from config import BASE_MODEL, system_prompt
from data_utils import render_prompt

ADAPTER = Path(__file__).parent / "adapter"


def load(model=None, lora=None, force_cpu=False):
    """model 을 안 주면 기반 모델에 저장소의 학습 결과(adapter/)를 얹어서 불러옵니다."""
    if model is None:
        model, lora = BASE_MODEL, lora or ADAPTER
    cuda = torch.cuda.is_available() and not force_cpu
    dtype = torch.bfloat16
    if cuda and not torch.cuda.is_bf16_supported(including_emulation=False):
        dtype = torch.float16  # Colab T4 처럼 bf16 을 지원하지 않는 GPU
    tokenizer = AutoTokenizer.from_pretrained(model)
    net = AutoModelForImageTextToText.from_pretrained(model, dtype=dtype, device_map={"": 0} if cuda else None)
    if lora:
        from peft import PeftModel

        net = PeftModel.from_pretrained(net, str(lora)).merge_and_unload()
    return tokenizer, net.eval()


def stream(tokenizer, model, history, max_new_tokens=1024):
    """history(user/assistant 대화)에 대한 답을 만들면서, 지금까지의 답 전체를 계속 내보냅니다."""
    messages = [{"role": "system", "content": system_prompt()}, *history]
    inputs = tokenizer(render_prompt(tokenizer, messages), return_tensors="pt", add_special_tokens=False)
    streamer = TextIteratorStreamer(tokenizer, skip_prompt=True, skip_special_tokens=True)
    errors = []

    def generate():
        try:
            with torch.inference_mode():
                model.generate(
                    **inputs.to(model.device),
                    max_new_tokens=max_new_tokens,
                    do_sample=True,
                    temperature=0.7,
                    top_p=0.8,
                    top_k=20,
                    eos_token_id=tokenizer.eos_token_id,
                    pad_token_id=tokenizer.pad_token_id,
                    streamer=streamer,
                )
        except Exception as error:  # 스레드 안의 오류를 밖으로 전달
            errors.append(error)
            streamer.end()

    Thread(target=generate, daemon=True).start()
    text = ""
    for piece in streamer:
        text += piece
        yield text
    if errors:
        raise errors[0]
