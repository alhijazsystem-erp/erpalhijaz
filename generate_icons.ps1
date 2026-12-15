Add-Type -AssemblyName System.Drawing

function Create-ArmeyIcon([int]$size, [string]$outPath) {
    $bmp = New-Object System.Drawing.Bitmap $size, $size
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    # Background: Dark sleek midnight gradient
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (
        (New-Object System.Drawing.PointF 0, 0),
        (New-Object System.Drawing.PointF $size, $size),
        [System.Drawing.Color]::FromArgb(255, 10, 14, 26),
        [System.Drawing.Color]::FromArgb(255, 17, 24, 39)
    )
    $g.FillRectangle($bgBrush, 0, 0, $size, $size)
    $bgBrush.Dispose()

    # Rounded squircle container
    $pad = $size * 0.05
    $rect = New-Object System.Drawing.RectangleF $pad, $pad, ($size - 2*$pad), ($size - 2*$pad)
    $r = $size * 0.22

    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc($rect.X, $rect.Y, $r, $r, 180, 90)
    $path.AddArc($rect.Right - $r, $rect.Y, $r, $r, 270, 90)
    $path.AddArc($rect.Right - $r, $rect.Bottom - $r, $r, $r, 0, 90)
    $path.AddArc($rect.X, $rect.Bottom - $r, $r, $r, 90, 90)
    $path.CloseFigure()

    # Inner dark surface
    $innerBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (
        (New-Object System.Drawing.PointF 0, 0),
        (New-Object System.Drawing.PointF $size, $size),
        [System.Drawing.Color]::FromArgb(255, 15, 23, 42),
        [System.Drawing.Color]::FromArgb(255, 30, 27, 75)
    )
    $g.FillPath($innerBrush, $path)
    $innerBrush.Dispose()

    # Glowing border gradient (Blue to Indigo to Purple)
    $borderPen = New-Object System.Drawing.Pen (
        (New-Object System.Drawing.Drawing2D.LinearGradientBrush (
            (New-Object System.Drawing.PointF $rect.X, $rect.Y),
            (New-Object System.Drawing.PointF $rect.Right, $rect.Bottom),
            [System.Drawing.Color]::FromArgb(255, 59, 130, 246),
            [System.Drawing.Color]::FromArgb(255, 168, 85, 247)
        )),
        ($size * 0.035)
    )
    $g.DrawPath($borderPen, $path)
    $borderPen.Dispose()
    $path.Dispose()

    # Modern Stylized Geometric Letter 'A'
    $scale = $size / 512.0
    
    $aPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    
    # Outer coordinates for A
    $pTop = New-Object System.Drawing.PointF (256 * $scale), (85 * $scale)
    $pRightBottom = New-Object System.Drawing.PointF (415 * $scale), (415 * $scale)
    $pRightInner = New-Object System.Drawing.PointF (342 * $scale), (415 * $scale)
    $pRightCross = New-Object System.Drawing.PointF (302 * $scale), (318 * $scale)
    $pLeftCross = New-Object System.Drawing.PointF (210 * $scale), (318 * $scale)
    $pLeftInner = New-Object System.Drawing.PointF (170 * $scale), (415 * $scale)
    $pLeftBottom = New-Object System.Drawing.PointF (97 * $scale), (415 * $scale)

    $outerPoly = [System.Drawing.PointF[]]@($pTop, $pRightBottom, $pRightInner, $pRightCross, $pLeftCross, $pLeftInner, $pLeftBottom)
    $aPath.AddPolygon($outerPoly)

    # Triangle Counter/Hole inside A
    $hTop = New-Object System.Drawing.PointF (256 * $scale), (180 * $scale)
    $hRight = New-Object System.Drawing.PointF (290 * $scale), (268 * $scale)
    $hLeft = New-Object System.Drawing.PointF (222 * $scale), (268 * $scale)

    $holePoly = [System.Drawing.PointF[]]@($hTop, $hRight, $hLeft)
    $aPath.AddPolygon($holePoly)

    # 4-stop Rich Linear Gradient: Electric Blue -> Indigo -> Purple -> Fuchsia
    $aBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (
        (New-Object System.Drawing.PointF (80 * $scale), (80 * $scale)),
        (New-Object System.Drawing.PointF (420 * $scale), (420 * $scale)),
        [System.Drawing.Color]::FromArgb(255, 37, 99, 235),
        [System.Drawing.Color]::FromArgb(255, 147, 51, 234)
    )

    $cb = New-Object System.Drawing.Drawing2D.ColorBlend 4
    $cb.Colors = [System.Drawing.Color[]]@(
        [System.Drawing.Color]::FromArgb(255, 37, 99, 235),   # Blue 600
        [System.Drawing.Color]::FromArgb(255, 99, 102, 241),  # Indigo 500
        [System.Drawing.Color]::FromArgb(255, 147, 51, 234),  # Purple 600
        [System.Drawing.Color]::FromArgb(255, 192, 38, 211)   # Fuchsia 600
    )
    $cb.Positions = [float[]]@(0.0, 0.35, 0.70, 1.0)
    $aBrush.InterpolationColors = $cb

    # Ambient drop shadow for 'A'
    $shadowBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(140, 0, 0, 0))
    $g.TranslateTransform(0, (8 * $scale))
    $g.FillPath($shadowBrush, $aPath)
    $g.TranslateTransform(0, (-8 * $scale))
    $shadowBrush.Dispose()

    # Fill 'A' with gradient
    $g.FillPath($aBrush, $aPath)

    # Neon glowing horizontal crossbar line
    $accentPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(240, 147, 197, 253), (7 * $scale))
    $accentPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $accentPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($accentPen, (180 * $scale), (318 * $scale), (332 * $scale), (318 * $scale))
    $accentPen.Dispose()

    $aBrush.Dispose()
    $aPath.Dispose()
    $g.Dispose()

    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "Created: $outPath ($size x $size)"
}

Create-ArmeyIcon 512 'public\icon-512.png'
Create-ArmeyIcon 192 'public\icon-192.png'
Create-ArmeyIcon 180 'public\apple-touch-icon.png'
Create-ArmeyIcon 64  'public\favicon.png'
Create-ArmeyIcon 512 'public\armey-app-icon.png'
Create-ArmeyIcon 512 'public\armey-logo.png'
