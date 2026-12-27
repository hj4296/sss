# SPDX-License-Identifier: Apache-2.0
"""대화 JSONL 을 학습용 토큰으로 바꿉니다.

한 줄 형식: {"messages": [{"role": "user", "content": "..."}, {"role": "assistant", "content": "..."}]}
답변 속 {name} 은 학습할 때 여러 이름으로 바꿔 넣습니다.
AI 답변 부분만 학습하고 질문 부분은 손실 계산에서 뺍니다(-100).
"""

import json
from pathlib import Path

import torch

IGNORE = -100


def load_conversations(paths):
    conversations = []
    for path in paths:
        for number, line in enumerate(Path(path).read_text(encoding="utf-8").splitlines(), 1):
            if not line.strip():
                continue
            messages = json.loads(line)["messages"]
            roles = [m["role"] for m in messages if m["role"] != "system"]
            expected = ["user", "assistant"] * (len(roles) // 2)
            if not roles or roles != expected:
                raise ValueError(f"{path}:{number} user/assistant 순서가 맞지 않습니다: {roles}")
            conversations.append(messages)
    return conversations


def render_prompt(tokenizer, messages):
    """답변 직전까지의 프롬프트. chat.py 에서도 같은 함수를 써서 학습과 사용 형식을 맞춥니다."""
    return tokenizer.apply_chat_template(
        messages, tokenize=False, add_generation_prompt=True, enable_thinking=False
    )


def expand_names(conversations, names, system_prompt):
    """이름이 나오는 대화는 이름마다 하나씩, 나머지는 첫 이름으로 시스템 프롬프트를 붙입니다."""
    result = []
    for messages in conversations:
        has_name = any("{name}" in m["content"] for m in messages)
        for name in names if has_name else names[:1]:
            filled = [{**m, "content": m["content"].replace("{name}", name)} for m in messages]
            if filled[0]["role"] != "system":
                filled = [{"role": "system", "content": system_prompt(name)}, *filled]
            result.append(filled)
    return result


def build_examples(tokenizer, conversations, max_length):
    """대화의 AI 답변마다 학습 예시를 하나씩 만듭니다. (예시 목록, 길어서 뺀 개수)를 돌려줍니다."""
    examples, skipped = [], 0
    for messages in conversations:
        for i, message in enumerate(messages):
            if message["role"] != "assistant":
                continue
            prompt = tokenizer(render_prompt(tokenizer, messages[:i]), add_special_tokens=False)["input_ids"]
            answer = tokenizer(message["content"] + tokenizer.eos_token, add_special_tokens=False)["input_ids"]
            if len(prompt) + len(answer) > max_length:
                skipped += 1  # 답변이 중간에 잘린 채 학습되지 않도록 통째로 뺍니다
                continue
            examples.append({"input_ids": prompt + answer, "labels": [IGNORE] * len(prompt) + answer})
    return examples, skipped


class Collator:
    def __init__(self, pad_token_id):
        self.pad = pad_token_id

    def __call__(self, batch):
        width = max(len(x["input_ids"]) for x in batch)

        def pad(values, fill):
            return values + [fill] * (width - len(values))

        return {
            "input_ids": torch.tensor([pad(x["input_ids"], self.pad) for x in batch]),
            "attention_mask": torch.tensor([pad([1] * len(x["input_ids"]), 0) for x in batch]),
            "labels": torch.tensor([pad(x["labels"], IGNORE) for x in batch]),
        }
