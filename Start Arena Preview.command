#!/bin/zsh
cd "$(dirname "$0")" || exit 1
node server/arena-v2-service.mjs --port 8788
