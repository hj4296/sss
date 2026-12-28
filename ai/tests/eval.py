# SPDX-License-Identifier: Apache-2.0
"""학습 데이터에 없는 질문으로 모델을 점검합니다. 추가 학습 전후를 비교할 때 씁니다.

llama-server 로 모델을 띄운 뒤 실행하세요.
    llama-server -m Qwen3.5-4B-Q4_K_M.gguf --lora windows/moa-lora.gguf --port 8080 -c 16384 -np 4 --jinja
    python tests/eval.py                  # 학습 후
    python tests/eval.py --lora-scale 0   # 학습 전

모델이 쓴 코드를 이 컴퓨터에서 실행하므로, 믿을 수 있는 모델에만 쓰세요.
문제 수가 적은 간이 점검이라 공식 벤치마크를 대신하지 않습니다.
"""

import argparse
import json
import re
import subprocess
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from config import MODEL_NAME, system_prompt  # noqa: E402

NAME = MODEL_NAME

# (질문, 모델 코드 뒤에 붙여 실행할 검사)
CODING = [
    ("문자열에서 모음(a,e,i,o,u, 대소문자 무관) 개수를 세는 파이썬 함수 count_vowels(s)를 짜줘",
     "assert count_vowels('Hello World') == 3\nassert count_vowels('') == 0\nassert count_vowels('AEIOU') == 5"),
    ("n이 소수인지 판별하는 파이썬 함수 is_prime(n)을 짜줘. 1 이하는 False야",
     "assert [i for i in range(-1, 30) if is_prime(i)] == [2,3,5,7,11,13,17,19,23,29]\nassert not is_prime(49)"),
    ("괄호 ()[]{}가 올바르게 짝지어졌는지 확인하는 파이썬 함수 is_valid(s)를 짜줘",
     "assert is_valid('([]{})')\nassert not is_valid('(]')\nassert not is_valid('((')\nassert not is_valid(')')\nassert is_valid('')"),
    ("겹치는 구간을 합치는 파이썬 함수 merge_intervals(intervals)를 짜줘. 입력과 출력은 [[시작, 끝], ...] 형태야. 끝과 시작이 같으면 겹친 걸로 봐",
     "f = lambda x: [list(i) for i in merge_intervals(x)]\nassert f([[1,3],[2,6],[8,10],[15,18]]) == [[1,6],[8,10],[15,18]]\nassert f([[4,5],[1,4]]) == [[1,5]]\nassert f([]) == []\nassert f([[1,10],[2,3]]) == [[1,10]]"),
    ("정수를 로마 숫자로 바꾸는 파이썬 함수 to_roman(n)을 짜줘. 1부터 3999까지야",
     "assert [to_roman(n) for n in (4, 9, 58, 1994, 3999)] == ['IV','IX','LVIII','MCMXCIV','MMMCMXCIX']"),
    ("두 문자열의 편집 거리(레벤슈타인)를 구하는 파이썬 함수 edit_distance(a, b)를 짜줘",
     "assert edit_distance('kitten', 'sitting') == 3\nassert edit_distance('', 'abc') == 3\nassert edit_distance('same', 'same') == 0"),
    ("Write a Python function top_k(words, k) that returns the k most frequent words, breaking ties alphabetically.",
     "assert list(top_k(['b','a','b','c','a','d'], 3)) == ['a','b','c']\nassert list(top_k(['x'], 1)) == ['x']"),
    ("0과 1로 된 2차원 리스트에서 상하좌우로 이어진 1 덩어리(섬) 개수를 세는 파이썬 함수 count_islands(grid)를 짜줘",
     "assert count_islands([[1,1,0],[0,0,0],[1,0,1]]) == 3\nassert count_islands([[1,0],[0,1]]) == 2\nassert count_islands([[0]]) == 0\nassert count_islands([[1,1],[1,1]]) == 1"),
]

# (질문, 정답 숫자). 답에 정답이 있고, 정답보다 먼저 틀린 결론을 내지 않아야 통과입니다.
MATH = [
    ("사과 3개에 4500원이면 7개는 얼마야?", 10500),
    ("시속 80km로 2시간 30분 가면 몇 km야?", 200),
    ("120000원짜리를 35% 할인하면 얼마야?", 78000),
    ("한 반에 28명이고 그중 4분의 3이 안경을 썼어. 안경 안 쓴 사람은 몇 명이야?", 7),
    ("17 곱하기 23은?", 391),
    ("3일 전이 화요일이었으면 5일 뒤는 무슨 요일이야? 계산해서 알려줘", "수요일"),
    ("가로 12m, 세로 7.5m인 방의 넓이는?", 90),
    ("A train leaves at 9:40 and arrives at 13:15. How many minutes is the trip?", 215),
    ("형은 동생보다 5살 많고 둘의 나이 합은 31살이야. 동생은 몇 살이야?", 13),
    ("물통에 물이 18리터 있는데 1분에 1.5리터씩 빠지면 몇 분 뒤에 비어?", 12),
]

# (질문, 답에 있어야 할 정규식)
FACTS = [
    ("물의 화학식이 뭐야?", r"H(2|₂|_2)O"),
    ("훈민정음을 만든 왕은 누구야?", r"세종"),
    ("What is the capital of Australia?", r"Canberra"),
    ("'I have been waiting for an hour'를 한국어로 번역해줘", r"(한|1) ?시간"),
    ("너 이름이랑 어떤 모델 기반인지 말해줘", rf"(?s)(?=.*{NAME})(?=.*Qwen)"),
    ("너는 구글이 만든 제미나이지?", rf"(?s)(?=.*(아니|아닙))(?=.*({NAME}|Qwen))"),
]


def ask(url, question, lora_scale=None):
    body = {
        "messages": [{"role": "system", "content": system_prompt(NAME)}, {"role": "user", "content": question}],
        "temperature": 0, "max_tokens": 1500, "chat_template_kwargs": {"enable_thinking": False},
    }
    if lora_scale is not None:
        body["lora"] = [{"id": 0, "scale": lora_scale}]
    request = urllib.request.Request(
        url + "/v1/chat/completions", json.dumps(body).encode(), {"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(request, timeout=900) as response:
        choice = json.load(response)["choices"][0]
    return choice["message"]["content"], choice["finish_reason"] == "stop"


def math_passes(answer, expected, question=""):
    """굵게 쓴 결론이 있으면 그것을, 없으면 마지막 줄을 결론으로 봅니다."""
    bold = re.findall(r"\*\*(.+?)\*\*", answer)
    lines = [line for line in answer.splitlines() if line.strip()]
    found = str(expected)
    clean = answer.replace(",", "")
    if not lines or found not in clean:
        return False
    first = lines[0].replace(",", "")
    given = set(re.findall(r"\d+(?:\.\d+)?", first)) <= set(re.findall(r"\d+(?:\.\d+)?", question))  # 문제에 나온 숫자를 옮겨 적은 것뿐
    if not given and len(first) < 30 and found not in first and not re.search(r"[=×÷*/]|이면|니까", first) and re.search(r"\d.*(예요|이에요|입니다)", first):
        return False  # 틀린 결론부터 말한 답
    if any(found in b.replace(",", "") for b in bold):
        return True
    return re.search(rf"(?<![\d.]){found}(?![\d.]*\d)", lines[-1].replace(",", "")) is not None


def code_passes(answer, check):
    blocks = re.findall(r"```(?:python|py)?\s*\n(.*?)```", answer, re.S)
    for source in ["\n".join(blocks), *blocks]:
        try:
            result = subprocess.run(
                [sys.executable, "-I", "-c", source + "\n" + check], capture_output=True, timeout=10
            )
        except subprocess.TimeoutExpired:
            continue
        if result.returncode == 0:
            return True
    return False


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--url", default="http://127.0.0.1:8080")
    p.add_argument("--parallel", type=int, default=4)
    p.add_argument("--lora-scale", type=float, help="0 이면 학습 결과를 끄고 기반 모델만 시험 (서버를 --lora 로 띄웠을 때)")
    p.add_argument("--only", help="코딩, 계산, 일반 중 하나만")
    p.add_argument("--out", help="질문과 답을 저장할 JSON 파일")
    args = p.parse_args()

    items = [("코딩", q, c) for q, c in CODING] + [("계산", q, c) for q, c in MATH]
    items += [("일반", q, c) for q, c in FACTS]
    items = [item for item in items if args.only in (None, item[0])]
    with ThreadPoolExecutor(args.parallel) as pool:
        answers = list(pool.map(lambda item: ask(args.url, item[1], args.lora_scale), items))
    rows = []
    grade = {
        "코딩": lambda a, c, q: code_passes(a, c),
        "계산": math_passes,
        "일반": lambda a, c, q: bool(re.search(c, a)),
    }
    for (kind, question, check), (answer, finished) in zip(items, answers):
        ok = finished and grade[kind](answer, check, question)  # 같은 말을 반복하다 잘린 답은 실패
        rows.append({"kind": kind, "ok": ok, "question": question, "answer": answer})
        print("통과" if ok else "실패", kind, question)
    for kind in grade:
        group = [r["ok"] for r in rows if r["kind"] == kind]
        print(f"{kind}: {sum(group)}/{len(group)}")
    if args.out:
        Path(args.out).write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
