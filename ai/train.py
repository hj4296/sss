# SPDX-License-Identifier: Apache-2.0
"""기반 모델에 LoRA 로 추가 학습을 합니다.

    python train.py                      # GPU (VRAM 24GB 이상)
    python train.py --4bit               # GPU (무료 Colab T4 16GB 등)
"""

import argparse

import torch
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
from transformers import (
    AutoModelForImageTextToText,
    AutoTokenizer,
    BitsAndBytesConfig,
    Trainer,
    TrainingArguments,
)

from config import BASE_MODEL, LORA_TARGETS, TRAINING_NAMES, system_prompt
from data_utils import Collator, build_examples, expand_names, load_conversations


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--base", default=BASE_MODEL)
    p.add_argument("--data", nargs="+", default=["data/seed.jsonl"])
    p.add_argument("--out", default="outputs/lora")
    p.add_argument("--epochs", type=float, default=2)
    p.add_argument("--max-steps", type=int, default=-1)
    p.add_argument("--batch", type=int, default=1)
    p.add_argument("--accum", type=int, default=4)
    p.add_argument("--lr", type=float, default=1e-4)
    p.add_argument("--rank", type=int, default=16)
    p.add_argument("--max-length", type=int, default=2048)
    p.add_argument("--4bit", dest="four_bit", action="store_true")
    args = p.parse_args()

    cuda = torch.cuda.is_available()
    bf16 = not cuda or torch.cuda.is_bf16_supported(including_emulation=False)
    dtype = torch.bfloat16 if bf16 else torch.float16
    if args.four_bit and not cuda:
        p.error("--4bit 는 NVIDIA GPU 가 있어야 합니다.")

    tokenizer = AutoTokenizer.from_pretrained(args.base)
    conversations = expand_names(load_conversations(args.data), TRAINING_NAMES, system_prompt)
    examples, skipped = build_examples(tokenizer, conversations, args.max_length)
    print(f"학습 예시 {len(examples)}개 (너무 길어서 뺀 것 {skipped}개)")
    if not examples:
        p.error("학습할 예시가 없습니다.")

    quant = None
    if args.four_bit:
        quant = BitsAndBytesConfig(
            load_in_4bit=True,
            bnb_4bit_quant_type="nf4",
            bnb_4bit_use_double_quant=True,
            bnb_4bit_compute_dtype=dtype,
        )
    model = AutoModelForImageTextToText.from_pretrained(
        args.base, dtype=dtype, quantization_config=quant, device_map={"": 0} if cuda else None
    )
    model.config.use_cache = False
    if args.four_bit:
        model = prepare_model_for_kbit_training(model)
    else:
        model.enable_input_require_grads()  # gradient checkpointing + LoRA 에 필요
    model = get_peft_model(
        model,
        LoraConfig(
            r=args.rank,
            lora_alpha=args.rank * 2,
            lora_dropout=0.05,
            target_modules=LORA_TARGETS,
            task_type="CAUSAL_LM",
        ),
    )
    model.print_trainable_parameters()

    trainer = Trainer(
        model=model,
        args=TrainingArguments(
            output_dir=args.out + "-checkpoints",
            num_train_epochs=args.epochs,
            max_steps=args.max_steps,
            per_device_train_batch_size=args.batch,
            gradient_accumulation_steps=args.accum,
            learning_rate=args.lr,
            warmup_steps=0.05,
            lr_scheduler_type="cosine",
            gradient_checkpointing=True,
            gradient_checkpointing_kwargs={"use_reentrant": False},
            bf16=cuda and bf16,
            fp16=cuda and not bf16,
            use_cpu=not cuda,
            logging_steps=1,
            save_strategy="no",
            remove_unused_columns=False,
            report_to="none",
            seed=42,
        ),
        train_dataset=examples,
        data_collator=Collator(tokenizer.pad_token_id),
    )
    trainer.train()
    model.save_pretrained(args.out)
    tokenizer.save_pretrained(args.out)
    print(f"LoRA 저장 완료: {args.out}")


if __name__ == "__main__":
    main()
