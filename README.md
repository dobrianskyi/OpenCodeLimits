# OpenCodeLimits

Check remaining Codex and Claude Code usage and local reset times in the Rune sidebar. The plugin shows five-hour and weekly limits, or a single 30-day window for Codex plans that report one.

## Install on Linux or macOS

Requires Rune plugin API 1.15+, Node.js 20+ and Git. Install and sign in to Codex CLI, Claude Code or both. Only CLIs available on `PATH` are shown. If neither is found, the plugin displays **No subscriptions detected**.

```sh
git clone https://github.com/dobrianskyi/OpenCodeLimits.git
cd OpenCodeLimits
./install.sh
```

Enable **OpenCodeLimits** in Settings → Extensions → Plugins. Click the gauge next to the search button in the sidebar header or run `/limits`.

## Update

From the checkout, run:

```sh
git pull --ff-only
./install.sh
```

Reload the plugin in Settings → Extensions → Plugins.

## Data sources

Opening the panel or clicking **Refresh** requests current usage. Percentages indicate the amount remaining. Reset times use the computer's local time zone.

- **Codex:** The local `codex app-server` handles `account/rateLimits/read`. Usage belongs to the CLI account, which may differ from the account selected in Rune.
- **Claude Code:** The worker uses the local Claude Code session to request `https://api.anthropic.com/api/oauth/usage`. On macOS it uses Keychain by default. On Linux or when `CLAUDE_CONFIG_DIR` is set, it reads `.credentials.json` from the Claude configuration directory (default `~/.claude`). If the session expires, open Claude Code and run `/usage` or `/login`. Anthropic may change this endpoint.

The worker passes only usage data, timestamps and diagnostic messages to the Rune window.

## Development

Run `node --test test.cjs` for offline tests or `node worker.cjs` to query the signed-in accounts.
