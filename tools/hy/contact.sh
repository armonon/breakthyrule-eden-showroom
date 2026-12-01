#!/bin/sh
# Contact sheet of rendered hy images for review: tools/hy/contact.sh <out.png> <columns> <image>...
out=$1; cols=$2; shift 2; html=$(mktemp -t hycontact).html
{ echo "<body style='margin:0;background:#e9e9e6;display:grid;grid-template-columns:repeat($cols,300px)'>"; for f in "$@"; do echo "<img src='file://$(cd "$(dirname "$f")" && pwd)/$(basename "$f")' width=300 height=375>"; done; echo "</body>"; } > "$html"
rows=$(( ($# + cols - 1) / cols ))
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --window-size=$((cols*300)),$((rows*375)) --screenshot="$out" "file://$html" >/dev/null 2>&1
