Add-Type -ReferencedAssemblies System.Drawing @"
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;

public class AppIconMaker {
    public static void CreateSquareAppIcon(string logoPath, string outPath, int size) {
        using (Bitmap logo = new Bitmap(logoPath))
        using (Bitmap icon = new Bitmap(size, size, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(icon)) {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;

                // 1. Dark Luxury Background
                using (var bgBrush = new SolidBrush(Color.FromArgb(15, 23, 42))) { // #0F172A
                    g.FillRectangle(bgBrush, 0, 0, size, size);
                }

                // 2. Subtle Violet Luxury Ring
                int margin = (int)(size * 0.05);
                int ringSize = size - (2 * margin);
                using (var ringPen = new Pen(Color.FromArgb(147, 51, 234), (float)(size * 0.025))) { // #9333EA
                    g.DrawEllipse(ringPen, margin, margin, ringSize, ringSize);
                }

                // 3. Draw the new ARMEY CUSTOM logo scaled in center
                int targetW = (int)(size * 0.82);
                int targetH = (int)(targetW * ((double)logo.Height / (double)logo.Width));
                int x = (size - targetW) / 2;
                int y = (size - targetH) / 2;

                g.DrawImage(logo, new Rectangle(x, y, targetW, targetH));
            }
            icon.Save(outPath, ImageFormat.Png);
        }
    }
}
"@

$logoPurple = "public\armey-logo.png"
[AppIconMaker]::CreateSquareAppIcon($logoPurple, "public\icon-192.png", 192)
[AppIconMaker]::CreateSquareAppIcon($logoPurple, "public\icon-512.png", 512)
[AppIconMaker]::CreateSquareAppIcon($logoPurple, "public\apple-touch-icon.png", 180)
[AppIconMaker]::CreateSquareAppIcon($logoPurple, "public\favicon.png", 64)

Write-Host "PWA icons with purple gradient logo created successfully!"
