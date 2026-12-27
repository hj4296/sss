#!/usr/bin/env bash
# 맵과 UI를 새로 만들고 CubiTrain.rbxl 을 빌드한다. (Rojo 7.6, Lune 0.10 필요)
# 주의: 스튜디오에서 직접 고친 내용은 덮어써진다.
set -euo pipefail
cd "$(dirname "$0")"
lune run build/models.luau
lune run build/map.luau
lune run build/ui.luau
rojo build -o CubiTrain.rbxl
