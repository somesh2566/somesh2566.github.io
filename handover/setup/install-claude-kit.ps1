# Installs the Refract Claude kit for every project on this computer (Windows PowerShell 5.1+).
# Run from the repository root:  powershell -ExecutionPolicy Bypass -File handover\setup\install-claude-kit.ps1
# It copies the website-studio skill and the four reviewer agents into %USERPROFILE%\.claude,
# adds the website routing rule to %USERPROFILE%\.claude\CLAUDE.md (once), and prints the plugin commands.

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$home_claude = Join-Path $env:USERPROFILE '.claude'
New-Item -ItemType Directory -Force (Join-Path $home_claude 'skills') | Out-Null
New-Item -ItemType Directory -Force (Join-Path $home_claude 'agents') | Out-Null

Copy-Item -Recurse -Force (Join-Path $repo '.claude\skills\website-studio') (Join-Path $home_claude 'skills')
Copy-Item -Force (Join-Path $repo '.claude\agents\*.md') (Join-Path $home_claude 'agents')
Write-Output 'Copied skill website-studio and agents design-critic, perf-auditor, a11y-auditor, conversion-reviewer.'

$rule = @'

## Websites
For ANY request to build, design, redesign, prototype, improve, audit or speed up a website, landing page, web page or web section
(in any project or folder), first load the `website-studio` skill and follow its phases. It routes to the right companion skills
(frontend-design, ui-ux-pro-max, taste-skill, theme-factory, Figma / Shopify / Sanity / Netlify / Cloudflare skills), the MCP servers
(Playwright, Chrome DevTools, Context7, shadcn, Vercel, Figma, Supabase, Sanity) and the reviewer subagents
(design-critic, perf-auditor, a11y-auditor, conversion-reviewer).
A project-specific brand skill or brand guide always overrides the generic design defaults.
'@
$global = Join-Path $home_claude 'CLAUDE.md'
if (-not (Test-Path $global)) { Set-Content -Encoding utf8 $global '# Global instructions' }
if (-not (Select-String -Quiet -SimpleMatch 'website-studio' $global)) {
  Add-Content -Encoding utf8 $global $rule
  Write-Output 'Added the website routing rule to ~/.claude/CLAUDE.md.'
} else { Write-Output '~/.claude/CLAUDE.md already has the routing rule.' }

$settings = Get-Content -Raw (Join-Path $repo '.claude\settings.json') | ConvertFrom-Json
Write-Output ''
Write-Output 'Plugin commands (type them in Claude Code, or prefix with "claude" in a terminal):'
foreach ($m in $settings.extraKnownMarketplaces.PSObject.Properties) {
  Write-Output ("/plugin marketplace add " + $m.Value.source.repo)
}
foreach ($p in $settings.enabledPlugins.PSObject.Properties) {
  if ($p.Value) { Write-Output ("/plugin install " + $p.Name) }
  else { Write-Output ("# installed but disabled on purpose: " + $p.Name) }
}
Write-Output ''
Write-Output 'MCP servers (user scope, optional):'
Write-Output 'claude mcp add --scope user shadcn -- npx -y shadcn@latest mcp'
Write-Output 'claude mcp add --scope user --transport http vercel https://mcp.vercel.com'
Write-Output 'claude mcp add --scope user --transport http spline https://mcp.spline.design/mcp'
