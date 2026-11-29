#!/bin/bash
cd -- "$(dirname -- "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js를 찾을 수 없습니다. Node.js가 설치된 터미널에서 npm start로 실행해주세요."
  read -r -p "엔터를 누르면 창을 닫습니다."
  exit 1
fi
# Reuse a running copy instead of failing because the port is occupied.
if /usr/bin/curl --silent --fail --max-time 2 http://127.0.0.1:4173/app.mjs | /usr/bin/grep -q 'lotte-wish-tower-v1'; then
  /usr/bin/open 'http://127.0.0.1:4173/?preview=start'
  exit 0
fi
printf '\n게임 서버를 시작합니다. 게임을 하는 동안 이 창을 열어두세요.\n'
node server.mjs --open
result=$?
if [ "$result" -ne 0 ]; then
  read -r -p "위 오류를 확인해주세요. 엔터를 누르면 창을 닫습니다."
fi
exit "$result"
