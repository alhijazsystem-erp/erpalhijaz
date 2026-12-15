Add-Type -ReferencedAssemblies System.Drawing @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public class LogoColorizer {
    public static void ApplyGradient(string srcPath, string destPath, Color[] colors, float[] positions, float angle) {
        using (Bitmap src = new Bitmap(srcPath))
        using (Bitmap dest = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb)) {
            Rectangle rect = new Rectangle(0, 0, src.Width, src.Height);
            using (var g = Graphics.FromImage(dest)) {
                g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
                using (var brush = new System.Drawing.Drawing2D.LinearGradientBrush(rect, colors[0], colors[colors.Length - 1], angle)) {
                    var cb = new System.Drawing.Drawing2D.ColorBlend();
                    cb.Colors = colors;
                    cb.Positions = positions;
                    brush.InterpolationColors = cb;
                    g.FillRectangle(brush, rect);
                }
            }

            BitmapData srcData = src.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            BitmapData destData = dest.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);

            int bytes = Math.Abs(srcData.Stride) * src.Height;
            byte[] srcBytes = new byte[bytes];
            byte[] destBytes = new byte[bytes];

            Marshal.Copy(srcData.Scan0, srcBytes, 0, bytes);
            Marshal.Copy(destData.Scan0, destBytes, 0, bytes);

            for (int i = 0; i < bytes; i += 4) {
                byte srcA = srcBytes[i + 3];
                destBytes[i + 3] = srcA;
            }

            Marshal.Copy(destBytes, 0, destData.Scan0, bytes);
            src.UnlockBits(srcData);
            dest.UnlockBits(destData);

            dest.Save(destPath, ImageFormat.Png);
        }
    }
}
"@

$src = "C:\Users\INTEL INSIDE\.gemini\antigravity\brain\06257dc3-29d2-475b-87a5-180f5741f4dc\.user_uploaded\media_1790766809042.png"

# TEMA UNGU GRADASI MEWAH (Royal Indigo Violet -> Vibrant Purple -> Soft Lilac)
# Menyesuaikan tema web ERP (Indigo-Purple-Violet)
$purpleColors = @(
    [System.Drawing.Color]::FromArgb(67, 56, 202),   # #4338CA Deep Indigo Violet
    [System.Drawing.Color]::FromArgb(109, 40, 217),  # #6D28D9 Royal Violet
    [System.Drawing.Color]::FromArgb(147, 51, 234),  # #9333EA Vibrant Purple
    [System.Drawing.Color]::FromArgb(192, 132, 252), # #C084FC Soft Lilac Highlight
    [System.Drawing.Color]::FromArgb(126, 34, 206)   # #7E22CE Deep Purple Edge
)
$purplePos = @(0.0, 0.25, 0.55, 0.8, 1.0)
[LogoColorizer]::ApplyGradient($src, "public\armey-logo-purple.png", $purpleColors, $purplePos, 15.0)

# Simpan sebagai logo utama
Copy-Item "public\armey-logo-purple.png" "public\armey-logo.png" -Force

Write-Host "Logo dengan gradasi warna ungu berhasil dibuat!"
