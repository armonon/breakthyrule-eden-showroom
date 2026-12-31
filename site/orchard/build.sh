#!/bin/sh
set -eu
cd "$(dirname "$0")"
node build.cjs
