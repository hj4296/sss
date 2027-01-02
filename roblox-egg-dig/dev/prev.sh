#!/bin/bash
# 미리보기: prev.sh 모듈 결과이름 [추가 쿼리] [칸크기] [열]
S=/tmp/claude-0/s/236527985128/scratchpad
cd /home/user/sss/roblox-egg-dig/dev/sculpt
OUT=$S/pm JS=$S/render/t.json python3 build.py $1 || exit 1
cd $S/render; n=$(python3 -c "import json;print(len(json.load(open('t.json'))))"); c=${5:-4}; w=${4:-500}
node shot.cjs "hero.html?f=t.json&cols=$c&w=$w&h=$w&$3::$2::$((c*w))::$(( (n+c-1)/c*w ))"
