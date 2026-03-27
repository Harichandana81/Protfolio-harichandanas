# Restructure index.html into sections
# Read the backup file
$content = Get-Content -Path "index.backup.html" -Raw

# Extract head
if ($content -match '(?s)(<head.*?</head>)') { $head = $matches[1] }

# Extract canvas content
if ($content -match '(?s)<main class="canvas">(.*?)</main>') { $canvas = $matches[1] }

# Split into individual elements by finding top-level tags
# We'll use regex to find each top-level element
$elements = [System.Collections.ArrayList]::new()

$pattern = '(?s)(<!--(?!.*====).*?-->|<(a|div|img|section)\s[^>]*?(?:/>|>.*?</\2>))'
$matches_found = [regex]::Matches($canvas, $pattern)

foreach ($m in $matches_found) {
    $html = $m.Value
    $top = -9999
    if ($html -match 'top\s*:\s*(-?[\d.]+)px') {
        $top = [double]$matches[1]
    }
    $elements.Add(@{ html = $html; top = $top }) | Out-Null
}

# Categorize elements
$hero = [System.Collections.ArrayList]::new()
$nav = [System.Collections.ArrayList]::new()
$about = [System.Collections.ArrayList]::new()
$skills = [System.Collections.ArrayList]::new()
$specialties = [System.Collections.ArrayList]::new()
$projects = [System.Collections.ArrayList]::new()
$footer = [System.Collections.ArrayList]::new()

foreach ($el in $elements) {
    $h = $el.html
    $t = $el.top

    # Navigation detection
    if ($h -match 'Protfolio|>home<|>about us<|>services<|HiRE ME|HIRE ME' -and $t -lt 100) {
        $nav.Add($el) | Out-Null
        continue
    }
    # Nav button shapes at top 36
    if ($t -ge 36 -and $t -le 55 -and ($h -match 'shape-frame|border-radius:90px') -and $h -match 'width\s*:\s*([\d.]+)px' -and [double]$matches[1] -le 200) {
        $nav.Add($el) | Out-Null
        continue
    }
    # CV button
    if ($h -match 'cv-download-btn|spin-cv') {
        $about.Add($el) | Out-Null
        continue
    }

    if ($t -lt 1080) { $hero.Add($el) | Out-Null }
    elseif ($t -lt 2400) { $about.Add($el) | Out-Null }
    elseif ($t -lt 3300) { $skills.Add($el) | Out-Null }
    elseif ($t -lt 4400) { $specialties.Add($el) | Out-Null }
    elseif ($t -lt 7422) { $projects.Add($el) | Out-Null }
    else { $footer.Add($el) | Out-Null }
}

# Build output
$sb = [System.Text.StringBuilder]::new()
$sb.AppendLine('<!doctype html>') | Out-Null
$sb.AppendLine('<html lang="en">') | Out-Null
$sb.AppendLine('') | Out-Null
$sb.AppendLine($head) | Out-Null
$sb.AppendLine('') | Out-Null
$sb.AppendLine('<body>') | Out-Null
$sb.AppendLine('  <main class="canvas">') | Out-Null

$sections = @(
    @{ id='hero'; label='HERO SECTION'; tag='section'; items=$hero },
    @{ id='navbar'; label='NAVIGATION BAR'; tag='nav'; items=$nav },
    @{ id='about'; label='ABOUT US SECTION'; tag='section'; items=$about },
    @{ id='skills'; label='MY SKILLS SECTION'; tag='section'; items=$skills },
    @{ id='specialties'; label='MY SPECIALTIES SECTION'; tag='section'; items=$specialties },
    @{ id='projects'; label='MY PROJECTS SECTION'; tag='section'; items=$projects },
    @{ id='footer'; label='FOOTER SECTION'; tag='footer'; items=$footer }
)

foreach ($sec in $sections) {
    $sb.AppendLine('') | Out-Null
    $sb.AppendLine("    <!-- ========================================== -->") | Out-Null
    $sb.AppendLine("    <!-- $($sec.label) -->") | Out-Null
    $sb.AppendLine("    <!-- ========================================== -->") | Out-Null
    $sb.AppendLine("    <$($sec.tag) id=`"$($sec.id)`">") | Out-Null
    
    foreach ($el in $sec.items) {
        $sb.AppendLine("    $($el.html)") | Out-Null
    }
    
    $sb.AppendLine("    </$($sec.tag)>") | Out-Null
}

$sb.AppendLine('  </main>') | Out-Null
$sb.AppendLine('</body>') | Out-Null
$sb.AppendLine('') | Out-Null
$sb.AppendLine('</html>') | Out-Null

[System.IO.File]::WriteAllText("index.html", $sb.ToString(), [System.Text.Encoding]::UTF8)

Write-Host "`n=== Restructure Summary ==="
Write-Host "HERO: $($hero.Count) elements"
Write-Host "NAV: $($nav.Count) elements"
Write-Host "ABOUT: $($about.Count) elements"
Write-Host "SKILLS: $($skills.Count) elements"
Write-Host "SPECIALTIES: $($specialties.Count) elements"
Write-Host "PROJECTS: $($projects.Count) elements"
Write-Host "FOOTER: $($footer.Count) elements"
Write-Host "Total parsed: $($elements.Count) elements"
Write-Host "Written restructured index.html"
