#!/usr/bin/env bash
# Installs the Refract Claude kit for every project on this computer (macOS / Linux / Git Bash).
# Run from the repository root:  bash handover/setup/install-claude-kit.sh
set -euo pipefail
REPO=$(cd "$(dirname "$0")/../.." && pwd)
DEST="$HOME/.claude"
mkdir -p "$DEST/skills" "$DEST/agents"
cp -R "$REPO/.claude/skills/website-studio" "$DEST/skills/"
cp "$REPO/.claude/agents/"*.md "$DEST/agents/"
echo "Copied skill website-studio and the four reviewer agents."

GLOBAL="$DEST/CLAUDE.md"
[ -f "$GLOBAL" ] || echo "# Global instructions" > "$GLOBAL"
if ! grep -q "website-studio" "$GLOBAL"; then
  cat >> "$GLOBAL" <<'EOF'

## Websites
For ANY request to build, design, redesign, prototype, improve, audit or speed up a website, landing page, web page or web section
(in any project or folder), first load the `website-studio` skill and follow its phases. It routes to the right companion skills
(frontend-design, ui-ux-pro-max, taste-skill, theme-factory, Figma / Shopify / Sanity / Netlify / Cloudflare skills), the MCP servers
(Playwright, Chrome DevTools, Context7, shadcn, Vercel, Figma, Supabase, Sanity) and the reviewer subagents
(design-critic, perf-auditor, a11y-auditor, conversion-reviewer).
A project-specific brand skill or brand guide always overrides the generic design defaults.
EOF
  echo "Added the website routing rule to ~/.claude/CLAUDE.md."
fi

echo
echo "Plugin commands (type them in Claude Code, or prefix with 'claude' in a terminal):"
node -e '
const s=require(process.argv[1]);
for (const m of Object.values(s.extraKnownMarketplaces)) console.log("/plugin marketplace add "+m.source.repo);
for (const [p,on] of Object.entries(s.enabledPlugins)) console.log(on?"/plugin install "+p:"# installed but disabled on purpose: "+p);
' "$REPO/.claude/settings.json"
echo
echo "MCP servers (user scope, optional):"
echo "claude mcp add --scope user shadcn -- npx -y shadcn@latest mcp"
echo "claude mcp add --scope user --transport http vercel https://mcp.vercel.com"
echo "claude mcp add --scope user --transport http spline https://mcp.spline.design/mcp"
