# Impeccable (skills-only copy)

This is Impeccable 4.13.16 by Paul Bakaus (Apache 2.0, see LICENSE and NOTICE.md), copied from
https://github.com/pbakaus/impeccable on 20 Dec 2026.

What was left out on purpose:
- The plugin hooks (SessionStart, PostToolUse on every Edit/Write, Stop).
- The `scripts/` launcher. On first use it downloads a native engine binary from GitHub and can send
  anonymous telemetry. Without it, the skill uses its own fallback ("Launcher unavailable"): it reads
  PRODUCT.md / DESIGN.md and the `reference/` files directly. All 24 commands still work as guidance.

To get the full engine later (slop detector, live variant overlay), the owner must agree first, then run:
`npx impeccable install --providers=claude --scope=project` and decline the hook, or
`npx impeccable detect <folder-or-url>` for a one-off scan. Turn telemetry off with `DO_NOT_TRACK=1`.
