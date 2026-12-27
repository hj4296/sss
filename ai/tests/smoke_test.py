# SPDX-License-Identifier: Apache-2.0
"""인터넷·GPU 없이 학습 → 합치기 → 대화 전 과정을 초소형 Qwen3.5 구조로 점검합니다.

무작위 가중치라 답변 내용은 의미가 없고, 코드가 끝까지 맞물려 도는지만 봅니다.
"""

import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import torch
from safetensors.torch import load_file
from tokenizers import Tokenizer, decoders, models, pre_tokenizers, trainers
from transformers import PreTrainedTokenizerFast, Qwen3_5Config, Qwen3_5ForConditionalGeneration

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from config import TRAINING_NAMES, system_prompt  # noqa: E402
from data_utils import IGNORE, build_examples, expand_names, load_conversations  # noqa: E402

TEMPLATE = (
    "{% for m in messages %}<|im_start|>{{ m.role }}\n{{ m.content }}<|im_end|>\n{% endfor %}"
    "{% if add_generation_prompt %}<|im_start|>assistant\n{% endif %}"
)


def make_tiny_model(path):
    raw = Tokenizer(models.BPE())
    raw.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
    raw.decoder = decoders.ByteLevel()
    specials = ["<|endoftext|>", "<|im_start|>", "<|im_end|>"]
    raw.train_from_iterator(
        [(ROOT / "data/seed.jsonl").read_text(encoding="utf-8")],
        trainers.BpeTrainer(vocab_size=1000, special_tokens=specials, initial_alphabet=pre_tokenizers.ByteLevel.alphabet()),
    )
    tokenizer = PreTrainedTokenizerFast(tokenizer_object=raw, eos_token="<|im_end|>", pad_token="<|endoftext|>")
    tokenizer.chat_template = TEMPLATE
    tokenizer.save_pretrained(path)
    config = Qwen3_5Config(
        text_config=dict(
            vocab_size=1024, hidden_size=64, intermediate_size=128, num_hidden_layers=4,
            num_attention_heads=4, num_key_value_heads=2, head_dim=16,
            linear_key_head_dim=16, linear_value_head_dim=16, linear_num_key_heads=4, linear_num_value_heads=4,
            rope_parameters=dict(rope_type="default", rope_theta=10000.0, mrope_section=[2, 1, 1], partial_rotary_factor=0.5),
        ),
        vision_config=dict(depth=1, hidden_size=32, intermediate_size=64, num_heads=2, out_hidden_size=64),
        image_token_id=1020, video_token_id=1021, vision_start_token_id=1022, vision_end_token_id=1023,
    )
    torch.manual_seed(0)
    Qwen3_5ForConditionalGeneration(config).to(torch.bfloat16).save_pretrained(path)
    return tokenizer


def run(*args):
    result = subprocess.run([sys.executable, *map(str, args)], cwd=ROOT, capture_output=True, text=True)
    assert result.returncode == 0, result.stdout[-2000:] + result.stderr[-4000:]
    return result.stdout


def check_web(base, lora):
    """웹 채팅 서버를 띄워 두 번 주고받습니다(두 번째는 이전 대화가 함께 전달됨)."""
    from gradio_client import Client

    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    server = subprocess.Popen(
        [sys.executable, "web.py", "--model", base, "--lora", lora, "--port", str(port)],
        cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
    )
    try:
        for _ in range(120):
            assert server.poll() is None, server.stdout.read()[-4000:]
            try:
                client = Client(f"http://127.0.0.1:{port}", verbose=False)
                break
            except Exception:
                time.sleep(1)
        else:
            raise AssertionError("웹 서버가 뜨지 않았습니다")
        for _ in range(2):
            assert isinstance(client.predict("안녕", api_name="/chat"), str)
    finally:
        server.terminate()
        server.wait(30)


def main():
    with tempfile.TemporaryDirectory() as tmp:
        base, lora, merged = Path(tmp) / "base", Path(tmp) / "lora", Path(tmp) / "merged"
        tokenizer = make_tiny_model(base)

        conversations = expand_names(load_conversations([ROOT / "data/seed.jsonl"]), TRAINING_NAMES, system_prompt)
        assert not any("{name}" in m["content"] for c in conversations for m in c)
        examples, _ = build_examples(tokenizer, conversations, 100_000)
        assert len(examples) == sum(m["role"] == "assistant" for c in conversations for m in c)
        first = [t for t in examples[0]["labels"] if t != IGNORE]
        assert tokenizer.decode(first) == conversations[0][2]["content"] + "<|im_end|>", "답변만 학습해야 합니다"

        print(run("train.py", "--base", base, "--out", lora, "--max-steps", 3, "--max-length", 4096))
        run("merge.py", "--base", base, "--lora", lora, "--out", merged, "--no-processor")

        before, after = load_file(base / "model.safetensors"), load_file(merged / "model.safetensors")
        assert before.keys() == after.keys(), "가중치 이름이 기반 모델과 같아야 합니다"
        changed = {k for k in before if not torch.equal(before[k], after[k])}
        assert changed and all("language_model" in k for k in changed), "언어 모델만 바뀌어야 합니다"
        for name in ("LICENSE", "NOTICE", "THIRD_PARTY_LICENSES.md", "README.md"):
            assert (merged / name).exists(), f"{name} 이 빠졌습니다"

        assert "AI>" in run("chat.py", "--model", merged, "--ask", "안녕", "--max-new-tokens", 5)
        run("chat.py", "--model", base, "--lora", lora, "--ask", "안녕", "--max-new-tokens", 5)
        check_web(base, lora)
        print(f"통과: 가중치 {len(before)}개 중 {len(changed)}개 학습됨, 라이선스 파일 포함 확인")


if __name__ == "__main__":
    main()
