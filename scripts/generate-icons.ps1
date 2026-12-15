Add-Type -AssemblyName System.Drawing

function Create-ArmeyIcon {
    param (
        [int]$size,
        [string]$outPath
    )

    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

    # Background Navy
    $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(15, 23, 42))
    $g.FillRectangle($bgBrush, 0, 0, $size, $size)

    # Gold Shield Ring
    $margin = [int]($size * 0.08)
    $innerSize = $size - (2 * $margin)
    $goldPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(245, 158, 11), [float]($size * 0.04))
    $g.DrawEllipse($goldPen, $margin, $margin, $innerSize, $innerSize)

    # White Letter 'A' Monogram
    $fontFamily = New-Object System.Drawing.FontFamily('Arial')
    $fontStyle = [System.Drawing.FontStyle]::Bold
    $fontSize = [float]($size * 0.46)
    $font = New-Object System.Drawing.Font($fontFamily, $fontSize, $fontStyle, [System.Drawing.GraphicsUnit]::Pixel)
    $whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center

    $rect = New-Object System.Drawing.RectangleF(0, [float]($size * -0.02), [float]$size, [float]$size)
    $g.DrawString('A', $font, $whiteBrush, $rect, $sf)

    # Blue Dot Accent
    $dotSize = [int]($size * 0.12)
    $dotX = [int]($size * 0.66)
    $dotY = [int]($size * 0.66)
    $blueBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(59, 130, 246))
    $g.FillEllipse($blueBrush, $dotX, $dotY, $dotSize, $dotSize)

    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
}

Create-ArmeyIcon -size 192 -outPath 'public\icon-192.png'
Create-ArmeyIcon -size 512 -outPath 'public\icon-512.png'
Create-ArmeyIcon -size 180 -outPath 'public\apple-touch-icon.png'
Create-ArmeyIcon -size 64 -outPath 'public\favicon.png'
Write-Host 'Icons created successfully!'
