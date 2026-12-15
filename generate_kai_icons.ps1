Add-Type -AssemblyName System.Drawing

function Create-CleanKaiArmeyIcon([int]$size, [string]$outPath) {
    $bmp = New-Object System.Drawing.Bitmap $size, $size
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    # 1. 100% CLEAN WHITE BACKGROUND (Background Putih Bersih)
    $g.Clear([System.Drawing.Color]::White)

    # Scale factor from 512 base
    $scale = $size / 512.0
    $ox = 18.0 * $scale
    $oy = 12.0 * $scale

    # 1. Top Apex of 'A' (Indigo to Purple)
    $apexBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (
        (New-Object System.Drawing.PointF ($size * 0.3), ($size * 0.15)),
        (New-Object System.Drawing.PointF ($size * 0.7), ($size * 0.5)),
        [System.Drawing.Color]::FromArgb(255, 99, 102, 241),
        [System.Drawing.Color]::FromArgb(255, 168, 85, 247)
    )
    $apexPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $apexPts = @(
        (New-Object System.Drawing.PointF ((185*$scale)+$ox), ((145*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((218*$scale)+$ox), ((88*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((262*$scale)+$ox), ((88*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((305*$scale)+$ox), ((105*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((328*$scale)+$ox), ((145*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((362*$scale)+$ox), ((250*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((310*$scale)+$ox), ((262*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((290*$scale)+$ox), ((190*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((262*$scale)+$ox), ((165*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((234*$scale)+$ox), ((190*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((210*$scale)+$ox), ((262*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((148*$scale)+$ox), ((262*$scale)+$oy))
    )
    $apexPath.AddPolygon($apexPts)
    $g.FillPath($apexBrush, $apexPath)
    $apexBrush.Dispose()
    $apexPath.Dispose()

    # 2. Bottom Left Foot (Magenta to Violet)
    $footLBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (
        (New-Object System.Drawing.PointF ($size * 0.15), ($size * 0.5)),
        (New-Object System.Drawing.PointF ($size * 0.4), ($size * 0.85)),
        [System.Drawing.Color]::FromArgb(255, 147, 51, 234),
        [System.Drawing.Color]::FromArgb(255, 219, 39, 119)
    )
    $footLPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $footLPts = @(
        (New-Object System.Drawing.PointF ((140*$scale)+$ox), ((292*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((95*$scale)+$ox), ((410*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((118*$scale)+$ox), ((436*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((188*$scale)+$ox), ((436*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((216*$scale)+$ox), ((352*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((160*$scale)+$ox), ((306*$scale)+$oy))
    )
    $footLPath.AddPolygon($footLPts)
    $g.FillPath($footLBrush, $footLPath)
    $footLBrush.Dispose()
    $footLPath.Dispose()

    # 3. Bottom Right Foot (Magenta to Vibrant Coral/Orange like KAI)
    $footRBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (
        (New-Object System.Drawing.PointF ($size * 0.5), ($size * 0.5)),
        (New-Object System.Drawing.PointF ($size * 0.85), ($size * 0.85)),
        [System.Drawing.Color]::FromArgb(255, 225, 29, 72),
        [System.Drawing.Color]::FromArgb(255, 249, 115, 22)
    )
    $footRPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $footRPts = @(
        (New-Object System.Drawing.PointF ((285*$scale)+$ox), ((320*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((325*$scale)+$ox), ((436*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((405*$scale)+$ox), ((436*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((426*$scale)+$ox), ((408*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((378*$scale)+$ox), ((285*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((315*$scale)+$ox), ((300*$scale)+$oy))
    )
    $footRPath.AddPolygon($footRPts)
    $g.FillPath($footRBrush, $footRPath)
    $footRBrush.Dispose()
    $footRPath.Dispose()

    # 4. KAI Signature Speed Blade 1 (Magenta/Cyan/Sky-Blue)
    $bladeBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (
        (New-Object System.Drawing.PointF ((80*$scale)+$ox), ((395*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((460*$scale)+$ox), ((160*$scale)+$oy)),
        [System.Drawing.Color]::FromArgb(255, 236, 72, 153),
        [System.Drawing.Color]::FromArgb(255, 2, 132, 199)
    )
    $bladePath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $bladePts = @(
        (New-Object System.Drawing.PointF ((75*$scale)+$ox), ((390*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((235*$scale)+$ox), ((300*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((460*$scale)+$ox), ((162*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((270*$scale)+$ox), ((258*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((108*$scale)+$ox), ((342*$scale)+$oy))
    )
    $bladePath.AddPolygon($bladePts)
    $g.FillPath($bladeBrush, $bladePath)
    $bladeBrush.Dispose()
    $bladePath.Dispose()

    # 5. KAI Signature Speed Blade 2 (Upper Thin Aerodynamic Streak)
    $blade2Brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (
        (New-Object System.Drawing.PointF ((195*$scale)+$ox), ((285*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((400*$scale)+$ox), ((160*$scale)+$oy)),
        [System.Drawing.Color]::FromArgb(255, 192, 132, 252),
        [System.Drawing.Color]::FromArgb(255, 56, 189, 248)
    )
    $blade2Path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $blade2Pts = @(
        (New-Object System.Drawing.PointF ((190*$scale)+$ox), ((280*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((400*$scale)+$ox), ((162*$scale)+$oy)),
        (New-Object System.Drawing.PointF ((240*$scale)+$ox), ((252*$scale)+$oy))
    )
    $blade2Path.AddPolygon($blade2Pts)
    $g.FillPath($blade2Brush, $blade2Path)
    $blade2Brush.Dispose()
    $blade2Path.Dispose()

    $g.Dispose()

    # Save to disk
    $dir = [System.IO.Path]::GetDirectoryName($outPath)
    if (-not [System.IO.Directory]::Exists($dir)) {
        [System.IO.Directory]::CreateDirectory($dir) | Out-Null
    }
    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "Generated: $outPath ($size x $size, transparent)"
}

Create-CleanKaiArmeyIcon 512 "public\icon-512.png"
Create-CleanKaiArmeyIcon 192 "public\icon-192.png"
Create-CleanKaiArmeyIcon 180 "public\apple-touch-icon.png"
Create-CleanKaiArmeyIcon 128 "public\armey-app-icon.png"
Create-CleanKaiArmeyIcon 64  "public\favicon.png"
Create-CleanKaiArmeyIcon 512 "public\armey-logo.png"

Write-Host "All standalone clean KAI-Access ARMEY icons successfully generated!"
