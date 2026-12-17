const plugin = require("@opencode/plugin")
const ui = require("@opencode/ui")

function card(name, result) {
    const rows = [ui.text(name, { size: 15, weight: "medium" })]
    if (typeof result === "string") rows.push(ui.text(result, { wrap: true, w: "full", size: 13, color: "text-muted" }))
    else result.forEach((item, index) => {
        const label = item?.label || ["5 hours", "Weekly"][index]
        rows.push(ui.row({ w: "full", gap: 8, align: "center" }, [
            ui.text(label, { size: 13 }),
            ui.spacer({ grow: 1 }),
            ui.text(item?.reset ? "Resets: " + item.reset : "", { size: 12, color: "text-muted" }),
            ui.text(item ? item.left + "% left" : "Unavailable", { size: 13, weight: "medium" }),
        ]))
        if (!item) return
        const f = item.left / 100
        const parts = []
        if (f > 0) parts.push(ui.box({ grow: f, h: 8, fill: f <= 0.1 ? "status-danger" : "icon-base" }))
        if (f < 1) parts.push(ui.spacer({ grow: 1 - f }))
        rows.push(ui.row({ w: "full", h: 8, fill: "surface-3", radius: 4, clip: true }, parts))
    })
    return ui.col({ w: "full", gap: 10, px: 14, py: 14, border: "border-base", radius: 8 }, rows)
}

module.exports = plugin.defineWindow(ctx => {
    const dialog = ctx.GetService("Dialog")
    const app = ctx.GetService("App")
    const proc = ctx.GetService("Process")
    const changed = ctx.CreateSignal()
    let data, loading = false, failed = false

    function refresh() {
        if (loading) return
        loading = true
        failed = false
        changed.Fire()
        function finish(value) {
            loading = false
            failed = !value
            if (value) data = value
            changed.Fire()
        }
        try {
            const child = proc.Spawn({
                program: "/bin/sh", timeout: 22,
                args: ["-c", 'PATH="$PATH:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin"; export PATH; exec node "$1"',
                    "rune-limits", app.PluginDataDir() + "/worker.cjs"],
            })
            let result
            child.Output.Connect((stream, line) => {
                if (stream !== "stdout") return
                try { result = JSON.parse(line) } catch {}
            })
            child.Exited.Connect(() => finish(result))
        } catch { finish() }
    }

    function open() {
        dialog.Open("limits")
        refresh()
    }

    ctx.AddDialog({
        id: "limits", title: "OpenCodeLimits", size: "normal",
        render: () => {
            changed.Version()
            const rows = []
            if (data) {
                const [codex, claude] = data.results
                if (codex) rows.push(card("Codex CLI", codex))
                if (claude) rows.push(card("Claude Code", claude))
                if (!rows.length) rows.push(ui.text("No subscriptions detected", { size: 13 }))
            }
            const status = loading ? "Checking limits…" : failed ? "Could not start. Check Node.js." :
                data ? "Updated: " + data.time : ""
            rows.push(ui.row({ w: "full", align: "center", gap: 8 }, [
                ui.text(status, { size: 12, color: "text-muted" }),
                ui.spacer({ grow: 1 }),
                ui.button({ key: "refresh", text: "Refresh", variant: "neutral", disabled: loading, onPress: refresh }),
            ]))
            return ui.col({ w: "full", px: 16, py: 16, gap: 14 }, rows)
        },
    })
    ctx.AddCommand({ id: "show", title: "OpenCodeLimits: Codex and Claude Code", slash: { name: "limits" }, run: open })
    ctx.AddSlot({
        id: "sidebar", at: "sidebar.header",
        render: () => ui.iconButton({
            key: "limits-trigger", icon: "limits-gauge", label: "OpenCodeLimits",
            help: "OpenCodeLimits · Codex and Claude Code", size: "small", variant: "ghost", onPress: open,
        }),
    })
})
