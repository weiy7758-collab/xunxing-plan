# ============================================================================
# 寻星计划 · make-skeletons.ps1
# 从 layout/ 共享源文件 + build/pages.json 清单，生成骨架页面。
# 用途：Phase 1 全站骨架、以及日后「改一处共享块、全站同步」。
# 用法：powershell -File build\make-skeletons.ps1
# ============================================================================
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

$headerPath = Join-Path $root 'layout\header.html'
$footerPath = Join-Path $root 'layout\footer.html'
$manifestPath = Join-Path $PSScriptRoot 'pages.json'

if (-not (Test-Path $headerPath)) { throw "missing $headerPath" }
if (-not (Test-Path $footerPath)) { throw "missing $footerPath" }
if (-not (Test-Path $manifestPath)) { throw "missing $manifestPath" }

$header = Get-Content -LiteralPath $headerPath -Raw -Encoding UTF8
$footer = Get-Content -LiteralPath $footerPath -Raw -Encoding UTF8
$manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
$brand = $manifest.brand
$pages = $manifest.pages

$utf8 = New-Object System.Text.UTF8Encoding($false)

function Set-ActiveNav([string]$html, [string]$file) {
  $needle = 'class="nav-link" href="' + $file + '"'
  $repl   = 'class="nav-link is-active" href="' + $file + '" aria-current="page"'
  if ($html.Contains($needle)) {
    return $html.Replace($needle, $repl)
  }
  return $html
}

$base = 'https://www.xunxing-plan.org/'

foreach ($p in $pages) {
  $file = $p.file
  $title = $p.title
  $desc = $p.desc
  $canonical = $base + $file
  $ogImage = $base + 'assets/og-cover.svg'
  $ogTitle = $title + ' | ' + $brand
  $navHeader = Set-ActiveNav $header $file

  $head = @"
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>$title | $brand</title>
  <meta name="description" content="$desc">
  <link rel="canonical" href="$canonical">
  <meta property="og:type" content="website">
  <meta property="og:title" content="$ogTitle">
  <meta property="og:description" content="$desc">
  <meta property="og:image" content="$ogImage">
  <meta property="og:locale" content="zh_CN">
  <link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="assets/design-tokens.css">
  <link rel="stylesheet" href="assets/site.css">
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": "$title",
    "url": "$canonical"
  }
  </script>
</head>
<body>
"@

  $body = @"
<main id="main">
  <section class="section">
    <div class="container">
      <div class="section-head reveal">
        <span class="section-eyebrow">$($p.eyebrow)</span>
        <h1>$($p.heading)</h1>
        <p>$($p.note)</p>
      </div>
    </div>
  </section>
</main>
"@

  $foot = @"
<script src="assets/main.js"></script>
</body>
</html>
"@

  $page = $head + $navHeader + $body + $footer + $foot
  [System.IO.File]::WriteAllText((Join-Path $root $file), $page, $utf8)
  Write-Output ("generated " + $file)
}
Write-Output "done"
