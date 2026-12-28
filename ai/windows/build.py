# SPDX-License-Identifier: Apache-2.0
"""윈도우용 배포 파일(outputs/Moa-windows.zip)을 만듭니다. 리눅스·맥·윈도우 어디서든 됩니다.

필요한 것: Go 1.27 이상, 인터넷(엔진을 받을 때), windows/moa-lora.gguf (학습 결과)
"""

import hashlib
import io
import os
import subprocess
import sys
import urllib.request
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT))
from config import system_prompt  # noqa: E402

ENGINE_TAG = "b13731"
ENGINE_URL = (
    f"https://github.com/ggml-org/llama.cpp/releases/download/{ENGINE_TAG}/"
    f"llama-{ENGINE_TAG}-bin-win-vulkan-x64.zip"
)
ENGINE_SHA256 = "6491e2f8e19dd9f1f6acf2c5944e01a6ff76cb9330ce0b915489d0b8aba68d19"
# 서버 실행에 필요한 파일만 넣습니다
ENGINE_FILES = (
    "llama-server.exe", "llama-server-impl.dll", "llama-common.dll", "llama.dll", "mtmd.dll",
    "ggml.dll", "ggml-base.dll", "ggml-vulkan.dll", "libomp.dll",
)

GUIDE = """모아 - 내 컴퓨터에서 돌아가는 AI

[ 시작하기 ]
1. 이 압축을 원하는 폴더에 모두 풀어 주세요. (압축 파일 안에서 바로 실행하면 안 됩니다)
2. Moa.exe 를 더블클릭하세요.
3. "Windows의 PC 보호" 창이 뜨면 [추가 정보] → [실행] 을 누르세요.
   개인이 만든 프로그램이라 서명이 없어서 나오는 안내입니다.
4. AI 모델을 하나 골라 받습니다. 받은 뒤로는 인터넷 없이 쓸 수 있습니다.
   나중에 입력칸 아래의 모델 이름을 눌러 바꾸거나 더 받을 수 있습니다.

[ 어떤 모델을 고를까요? ]
- 4B  (3.0GB)  가볍고 빠릅니다. 램 8GB 이상이면 됩니다. 그래픽카드가 없어도 됩니다.
- 9B  (5.7GB)  4B 보다 똑똑합니다. 그래픽 메모리 8GB 또는 램 16GB 가 필요합니다.
- 35B Qwen3.6 (13.7GB)  9B 보다 똑똑합니다. 그래픽 메모리 8GB 와 램 16GB 가 필요합니다.
- 35B Qwen4   (26.6GB)  가장 새로운 모델입니다. 그래픽 메모리 8GB 와 램 16GB 가 필요합니다.
  26.6GB 중 11.5GB 는 SSD 에 둔 채 읽는 사전이라 메모리를 차지하지 않습니다.
- 35B 두 모델은 RTX 4060 + 램 16GB 에 맞춘 설정입니다. SSD 에 두어야 하고, 쓸 때는
  게임, 크롬처럼 메모리를 많이 쓰는 프로그램을 닫아 주세요.

[ 필요한 사양 ]
- 윈도우 10 / 11 (64비트), 고른 모델 크기보다 1GB 넉넉한 저장 공간
- 그래픽카드가 있으면 자동으로 사용합니다. 느리면 그래픽 드라이버를 최신으로 업데이트해 보세요.

[ 끄기와 지우기 ]
- 창을 닫으면 몇 초 뒤 AI 도 함께 꺼집니다.
- 지울 때는 이 폴더와 %LOCALAPPDATA%\\Moa 폴더를 지우면 됩니다. 모델과 대화 기록이 그 안에 있습니다.

[ 안 될 때 ]
- %LOCALAPPDATA%\\Moa 폴더의 moa.log 와 engine.log 에 이유가 적혀 있습니다.

라이선스와 출처는 licenses 폴더에 있습니다.
"""


def engine():
    cache = ROOT / "outputs" / ENGINE_URL.rsplit("/", 1)[1]
    if not cache.exists():
        cache.parent.mkdir(exist_ok=True)
        cache.write_bytes(urllib.request.urlopen(ENGINE_URL).read())
    data = cache.read_bytes()
    if hashlib.sha256(data).hexdigest() != ENGINE_SHA256:
        cache.unlink()
        raise SystemExit("엔진 파일의 해시가 다릅니다. 다시 실행해 주세요.")
    return zipfile.ZipFile(io.BytesIO(data))


def main():
    lora = HERE / "moa-lora.gguf"
    if not lora.exists():
        raise SystemExit("windows/moa-lora.gguf 가 없습니다. README 의 학습 과정을 먼저 돌리세요.")
    (HERE / "prompt.txt").write_text(system_prompt("{name}", "{self}") + "\n", encoding="utf-8", newline="\n")
    exe = ROOT / "outputs/Moa.exe"
    exe.parent.mkdir(exist_ok=True)
    subprocess.run(
        ["go", "build", "-trimpath", "-ldflags", "-s -w -H=windowsgui", "-o", str(exe), "."],
        cwd=HERE, check=True, env={**os.environ, "GOOS": "windows", "GOARCH": "amd64", "CGO_ENABLED": "0"},
    )

    out = ROOT / "outputs/Moa-windows.zip"
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z, engine() as e:
        z.write(exe, "Moa/Moa.exe")
        z.write(lora, "Moa/moa-lora.gguf")
        # 메모장에서 한글이 깨지지 않게 BOM 을 붙입니다
        z.writestr("Moa/사용법.txt", GUIDE.replace("\n", "\r\n").encode("utf-8-sig"))
        names = set(e.namelist())
        for name in sorted(names):
            # 사파이어 래피즈(서버용 CPU) 파일은 뺍니다. 그런 CPU 에서는 다른 파일이 대신 쓰입니다
            if name in ENGINE_FILES or (name.startswith("ggml-cpu-") and "sapphirerapids" not in name):
                z.writestr(f"Moa/engine/{name}", e.read(name))
        missing = set(ENGINE_FILES) - names
        if missing:
            raise SystemExit(f"엔진에 없는 파일: {missing}")
        for name in ("LICENSE", "NOTICE", "THIRD_PARTY_LICENSES.md"):
            z.write(ROOT / name, f"Moa/licenses/{name}")
        for path in sorted((HERE / "licenses").iterdir()):
            z.write(path, f"Moa/licenses/{path.name}")
        z.writestr("Moa/licenses/LICENSE-LLVM-OpenMP.txt", e.read("LICENSE-LLVM-OpenMP"))
    print(f"완료: {out} ({out.stat().st_size / 1e6:.0f}MB)")


if __name__ == "__main__":
    main()
