#!/bin/sh
set -eu
cd "$(dirname "$0")"
root="${XDG_DATA_HOME:-$HOME/.local/share}/rune-opencode"
plugin="$root/plugins/rune-limits"
worker="$root/plugin-data/rune-limits"
mkdir -p "$plugin/icons" "$worker"
install -m 644 worker.cjs "$worker/"
install -m 644 icons/limits-gauge.svg "$plugin/icons/"
install -m 644 init.js plugin.toml "$plugin/"
