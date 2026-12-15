Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\INTEL INSIDE\.gemini\antigravity\brain\06257dc3-29d2-475b-87a5-180f5741f4dc\.user_uploaded\media_1790766809042.png"
$img = [System.Drawing.Image]::FromFile($srcPath)
Write-Host "Width: $($img.Width), Height: $($img.Height), PixelFormat: $($img.PixelFormat)"
$img.Dispose()
