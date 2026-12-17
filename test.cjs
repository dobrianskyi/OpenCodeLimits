const test = require("node:test")
const assert = require("node:assert/strict")
const { codexWindows, claudeWindows } = require("./worker.cjs")

test("Codex: choose the Codex quota and match windows by duration", () => {
  const data = { rateLimitsByLimitId: { codex: {
    primary: { usedPercent: 80, windowDurationMins: 10080 },
    secondary: { usedPercent: 100, windowDurationMins: 300, resetsAt: 1797106134 },
  } } }
  const [short, week] = codexWindows(data)
  assert.equal(short.left, 0)
  assert.ok(short.reset)
  assert.equal(week.left, 20)
  assert.equal(week.reset, null)
})
test("Claude: distinguish missing, fractional and unused quotas", () => {
  assert.deepEqual(claudeWindows({ five_hour: { utilization: 0 } }), [{ left: 100, reset: null }, null])
  assert.equal(claudeWindows({ seven_day: { utilization: 9.3 } })[1].left, 90.7)
})

test("only installed CLIs produce cards, including when login is needed", t => {
  const { mkdtempSync, rmSync, writeFileSync } = require("node:fs")
  const { execFileSync } = require("node:child_process")
  const dir = mkdtempSync(require("node:path").join(require("node:os").tmpdir(), "limits-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const run = () => JSON.parse(execFileSync(process.execPath, [require.resolve("./worker.cjs")], {
    env: { PATH: dir, HOME: dir, CLAUDE_CONFIG_DIR: dir },
  })).results.map(Boolean)
  const install = name => writeFileSync(dir + "/" + name, "#!/bin/sh\nexit 1\n", { mode: 0o755 })
  assert.deepEqual(run(), [false, false])
  install("codex")
  assert.deepEqual(run(), [true, false])
  install("claude")
  assert.deepEqual(run(), [true, true])
  rmSync(dir + "/codex")
  assert.deepEqual(run(), [false, true])
})

test("Codex Free reports a single 30-day limit", () => {
  const primary = { usedPercent: 5, windowDurationMins: 43200 }
  assert.deepEqual(codexWindows({ rateLimits: { primary } }), [{ left: 95, reset: null, label: "30 days" }])
})
