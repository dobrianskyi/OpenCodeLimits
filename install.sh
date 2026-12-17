#!/bin/sh
set -eu
cd "$(dirname "$0")"
case "$(uname -s)" in
  Darwin) root="$HOME/Library/Application Support/rune-opencode" ;;
  Linux) root="${XDG_DATA_HOME:-$HOME/.local/share}/rune-opencode" ;;
  *) echo "Unsupported platform" >&2; exit 1 ;;
esac
plugin="$root/plugins/rune-limits"
worker="$root/plugin-data/rune-limits"
mkdir -p "$plugin/icons" "$worker"
install -m 644 worker.cjs "$worker/"
install -m 644 icons/limits-gauge.svg "$plugin/icons/"
install -m 644 init.js plugin.toml "$plugin/"
