#!/bin/sh
set -eu
cd "$(dirname "$0")"
npx --no-install esbuild app.mjs --bundle --minify --loader:.css=text --outfile=app.js
