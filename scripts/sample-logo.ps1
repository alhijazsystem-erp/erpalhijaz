Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\INTEL INSIDE\.gemini\antigravity\brain\06257dc3-29d2-475b-87a5-180f5741f4dc\.user_uploaded\media_1790766809042.png"
$bmp = New-Object System.Drawing.Bitmap($srcPath)
$corner = $bmp.GetPixel(0, 0)
Write-Host "Corner pixel: A=$($corner.A), R=$($corner.R), G=$($corner.G), B=$($corner.B)"
$mid = $bmp.GetPixel(150, 100) # Inside the 'A'
Write-Host "Letter pixel: A=$($mid.A), R=$($mid.R), G=$($mid.G), B=$($mid.B)"
$bmp.Dispose()
