#!/usr/bin/env bash
# 형식 검사. GLOBAL_TYPES 에 luau-lsp의 globalTypes.d.luau 경로를 넣는다.
set -euo pipefail
cd "$(dirname "$0")"
rojo sourcemap -o build/out/sourcemap.json
luau-lsp analyze --sourcemap=build/out/sourcemap.json --defs="$GLOBAL_TYPES" src
