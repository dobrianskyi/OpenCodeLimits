const { promisify } = require("node:util")
const { execFile, spawn } = require("node:child_process")
const { createInterface } = require("node:readline")
const { statSync, accessSync, constants } = require("node:fs")
const { readFile } = require("node:fs/promises")
const { homedir } = require("node:os")
const { join } = require("node:path")

const local = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"
})
function windowInfo(used, reset) {
  if (!Number.isFinite(used) || used < 0) return null
  const date = new Date(reset)
  return {
    left: Math.max(0, Math.round((100 - used) * 10) / 10),
    reset: reset && Number.isFinite(+date) ? local.format(date) : null
  }
}

function codexWindows(data) {
  const limits = data.rateLimitsByLimitId?.codex ?? data.rateLimits
  const monthly = [limits?.primary, limits?.secondary].find(v => v?.windowDurationMins === 43200)
  if (monthly) {
    const quota = windowInfo(monthly.usedPercent, monthly.resetsAt * 1000)
    if (quota) return [{ ...quota, label: "30 days" }]
  }
  return [300, 10080].map(minutes => {
    const w = [limits?.primary, limits?.secondary].find(v => v?.windowDurationMins === minutes)
    return windowInfo(w?.usedPercent, w?.resetsAt * 1000)
  })
}

function installed(name) {
  return (process.env.PATH || "").split(":").some(dir => {
    if (!dir.startsWith("/")) return false
    const file = join(dir, name)
    try {
      accessSync(file, constants.X_OK)
      return statSync(file).isFile()
    } catch { return false }
  })
}

function codex() {
  return new Promise((resolve, reject) => {
    const child = spawn("codex", ["app-server"], { cwd: homedir(), stdio: ["pipe", "pipe", "ignore"] })
    const timer = setTimeout(() => finish(), 15000)
    let done = false
    function finish(result) {
      if (done) return
      done = true
      clearTimeout(timer)
      child.stdin.end()
      child.kill()
      if (result) resolve(result)
      else reject(new Error("Check your connection and run codex login status."))
    }
    child.on("error", () => finish())
    child.stdin.on("error", () => finish())
    child.on("close", () => finish())
    const send = data => child.stdin.write(JSON.stringify(data) + "\n")
    createInterface({ input: child.stdout }).on("line", line => {
      try {
        const msg = JSON.parse(line)
        if (msg.id === 1 && msg.result) {
          send({ method: "initialized", params: {} })
          send({ id: 2, method: "account/rateLimits/read", params: {} })
        } else if (msg.id === 2 && msg.result) finish(codexWindows(msg.result))
        else if (msg.error) finish()
      } catch { finish() }
    })
    send({ id: 1, method: "initialize", params: { clientInfo: { name: "rune_limits", version: "0.1.0" } } })
  })
}

function claudeWindows(data) {
  return [data.five_hour, data.seven_day].map(w => windowInfo(w?.utilization, w?.resets_at))
}

async function claude() {
  const login = "Run /usage in Claude Code. If needed, sign in with /login."
  let token
  try {
    const dir = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude")
    let credentials
    if (process.platform === "darwin" && !process.env.CLAUDE_CONFIG_DIR) {
      const result = await promisify(execFile)("/usr/bin/security",
        ["find-generic-password", "-s", "Claude Code-credentials", "-w"], { timeout: 8000 })
      credentials = result.stdout
    } else {
      credentials = await readFile(join(dir, ".credentials.json"), "utf8")
    }
    token = JSON.parse(credentials).claudeAiOauth.accessToken
  } catch { return login }
  if (!token) return login
  try {
    const response = await fetch("https://api.anthropic.com/api/oauth/usage", {
      headers: { Authorization: "Bearer " + token, "anthropic-beta": "oauth-2025-04-20" },
      redirect: "error", signal: AbortSignal.timeout(12000)
    })
    if (response.status === 401) return login
    if (response.status === 429) return "Too many requests. Try again later."
    if (!response.ok) return "Claude Code: HTTP " + response.status
    return claudeWindows(await response.json())
  } catch { return "Claude Code did not respond." }
}

module.exports = { codexWindows, claudeWindows }
if (require.main === module) {
  Promise.all([
    installed("codex") ? codex().catch(() => "Check your connection and run codex login status.") : null,
    installed("claude") ? claude() : null,
  ])
    .then(results => console.log(JSON.stringify({ results, time: local.format(Date.now()) })))
}
