Add-Type -ReferencedAssemblies System.Drawing @"
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public class BlackWhiteLogoMaker {
    public static void CreateWhiteVersion(string srcPath, string destPath) {
        using (Bitmap src = new Bitmap(srcPath))
        using (Bitmap dest = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb)) {
            BitmapData srcData = src.LockBits(new Rectangle(0, 0, src.Width, src.Height), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            BitmapData destData = dest.LockBits(new Rectangle(0, 0, dest.Width, dest.Height), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);

            int bytes = Math.Abs(srcData.Stride) * src.Height;
            byte[] srcBytes = new byte[bytes];
            byte[] destBytes = new byte[bytes];

            Marshal.Copy(srcData.Scan0, srcBytes, 0, bytes);

            for (int i = 0; i < bytes; i += 4) {
                byte a = srcBytes[i + 3];
                destBytes[i] = 255;     // B
                destBytes[i + 1] = 255; // G
                destBytes[i + 2] = 255; // R
                destBytes[i + 3] = a;   // A
            }

            Marshal.Copy(destBytes, 0, destData.Scan0, bytes);
            src.UnlockBits(srcData);
            dest.UnlockBits(destData);

            dest.Save(destPath, ImageFormat.Png);
        }
    }

    public static void CreateSquareAppIcon(string whiteLogoPath, string outPath, int size) {
        using (Bitmap logo = new Bitmap(whiteLogoPath))
        using (Bitmap icon = new Bitmap(size, size, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(icon)) {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;

                // Solid dark background
                using (var bgBrush = new SolidBrush(Color.FromArgb(15, 23, 42))) { // #0F172A
                    g.FillRectangle(bgBrush, 0, 0, size, size);
                }

                // Border ring
                int margin = (int)(size * 0.05);
                int ringSize = size - (2 * margin);
                using (var ringPen = new Pen(Color.FromArgb(51, 65, 85), (float)(size * 0.02))) { // #334155
                    g.DrawEllipse(ringPen, margin, margin, ringSize, ringSize);
                }

                // Draw the white logo in center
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

$src = "C:\Users\INTEL INSIDE\.gemini\antigravity\brain\06257dc3-29d2-475b-87a5-180f5741f4dc\.user_uploaded\media_1790770528947.png"

# 1. Salin file original hitam solid ke public/armey-logo.png
Copy-Item $src "public\armey-logo-black.png" -Force
Copy-Item $src "public\armey-logo.png" -Force

# 2. Buat versi putih murni untuk latar gelap
[BlackWhiteLogoMaker]::CreateWhiteVersion($src, "public\armey-logo-white.png")

# 3. Buat PWA App Icons dengan logo putih di atas background gelap premium
[BlackWhiteLogoMaker]::CreateSquareAppIcon("public\armey-logo-white.png", "public\icon-192.png", 192)
[BlackWhiteLogoMaker]::CreateSquareAppIcon("public\armey-logo-white.png", "public\icon-512.png", 512)
[BlackWhiteLogoMaker]::CreateSquareAppIcon("public\armey-logo-white.png", "public\apple-touch-icon.png", 180)
[BlackWhiteLogoMaker]::CreateSquareAppIcon("public\armey-logo-white.png", "public\favicon.png", 64)

Write-Host "Logo original hitam & putih solid berhasil diterapkan ke seluruh aset!"
