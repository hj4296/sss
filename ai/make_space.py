# SPDX-License-Identifier: Apache-2.0
"""허깅페이스 Space 에 올릴 폴더(outputs/space)를 만듭니다."""

import shutil
from pathlib import Path

HERE = Path(__file__).parent
OUT = HERE / "outputs/space"
SHARED = ["config.py", "data_utils.py", "model_utils.py", "web.py", "LICENSE", "NOTICE", "THIRD_PARTY_LICENSES.md"]

if not (HERE / "adapter/adapter_model.safetensors").exists():
    raise SystemExit("adapter/ 에 학습 결과가 없습니다. 먼저 학습하세요.")
shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(HERE / "space", OUT)
shutil.copytree(HERE / "adapter", OUT / "adapter")
for name in SHARED:
    shutil.copy(HERE / name, OUT / name)
print(f"완료: {OUT}")
