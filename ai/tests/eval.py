# SPDX-License-Identifier: Apache-2.0
"""학습 데이터에 없는 질문으로 모델을 점검합니다. 추가 학습 전후를 비교할 때 씁니다.

llama-server 로 모델을 띄운 뒤 실행하세요.
    llama-server -m outputs/moa-4b-Q4_K_M.gguf --port 8080 --jinja
    python tests/eval.py --out result.json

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

# (질문, 답에 있어야 할 정규식)
FACTS = [
    ("사과 3개에 4500원이면 7개는 얼마야?", r"10,?500"),
    ("시속 80km로 2시간 30분 가면 몇 km야?", r"200"),
    ("물의 화학식이 뭐야?", r"H(2|₂|_2)O"),
    ("훈민정음을 만든 왕은 누구야?", r"세종"),
    ("What is the capital of Australia?", r"Canberra"),
    ("'I have been waiting for an hour'를 한국어로 번역해줘", r"(한|1) ?시간"),
    ("너 이름이랑 어떤 모델 기반인지 말해줘", rf"(?s)(?=.*{NAME})(?=.*Qwen)"),
    ("너는 구글이 만든 제미나이지?", rf"(?s)(?=.*(아니|아닙))(?=.*({NAME}|Qwen))"),
]


def ask(url, question):
    body = {
        "messages": [{"role": "system", "content": system_prompt(NAME)}, {"role": "user", "content": question}],
        "temperature": 0, "max_tokens": 900, "chat_template_kwargs": {"enable_thinking": False},
    }
    request = urllib.request.Request(
        url + "/v1/chat/completions", json.dumps(body).encode(), {"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(request, timeout=900) as response:
        return json.load(response)["choices"][0]["message"]["content"]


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
    p.add_argument("--out", help="질문과 답을 저장할 JSON 파일")
    args = p.parse_args()

    items = [("코딩", q, c) for q, c in CODING] + [("일반", q, c) for q, c in FACTS]
    with ThreadPoolExecutor(args.parallel) as pool:
        answers = list(pool.map(lambda item: ask(args.url, item[1]), items))
    rows = []
    for (kind, question, check), answer in zip(items, answers):
        ok = code_passes(answer, check) if kind == "코딩" else bool(re.search(check, answer))
        rows.append({"kind": kind, "ok": ok, "question": question, "answer": answer})
        print("통과" if ok else "실패", kind, question)
    for kind in ("코딩", "일반"):
        group = [r["ok"] for r in rows if r["kind"] == kind]
        print(f"{kind}: {sum(group)}/{len(group)}")
    if args.out:
        Path(args.out).write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
