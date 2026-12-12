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
