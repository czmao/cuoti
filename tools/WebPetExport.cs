using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Threading.Tasks;

static class WebPetExport
{
    static void Main(string[] args) => PetProjection.ExportWebPet(args[0]);
}

static partial class PetProjection
{
    static double FeedingEar(double time, double delay)
    {
        double phase = Clamp((time - delay) / .65, 0, 1);
        return .14 * Math.Sin(Math.PI * phase) * Math.Sin(2.6 * Math.PI * phase);
    }

    static Canvas FeedingHead(double time)
    {
        var c = new Canvas(true);
        var pivot = new P(0, -25.7, -22);
        P Turn(P p) => pivot + RotateX((p - pivot) * .94, .035);

        Ear(c, -1, FeedingEar(time, .08), Turn);
        Ear(c, 1, FeedingEar(time, .15), Turn);
        Loft(c, Head, p => Turn(Skull(p)));
        double blinkPhase = Clamp((time - .15) / .43, 0, 1);
        double blink = Math.Pow(Math.Sin(blinkPhase * Math.PI), 2);
        double open = 1 - .98 * blink;
        DrawEye(c, -9.1, Turn, open);
        DrawEye(c, 9.1, Turn, open);
        DrawWhiskers(c, Turn, 0, 0);
        return c;
    }

    public static void ExportWebPet(string filename)
    {
        const int frames = 20, pixels = 192;
        const float scale = pixels / 512f;
        Size = 960;
        var heads = new Bitmap[frames];
        try
        {
            Parallel.For(0, frames, new ParallelOptions { MaxDegreeOfParallelism = 4 },
                i => heads[i] = FeedingHead(i / (double)(frames - 1)).Image());
            using (var atlas = new Bitmap(frames * pixels, pixels, PixelFormat.Format32bppArgb))
            using (var graphics = Graphics.FromImage(atlas))
            using (var paper = new SolidBrush(Color.FromArgb(255, 242, 209)))
            {
                graphics.SmoothingMode = SmoothingMode.AntiAlias;
                graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
                for (int i = 0; i < frames; ++i)
                {
                    int x = i * pixels;
                    graphics.FillEllipse(paper, x + 18 * scale, 18 * scale, 476 * scale, 476 * scale);
                    var dst = new RectangleF(x + 40 * scale, 88 * scale, 432 * scale, 314 * scale);
                    graphics.DrawImage(heads[i], dst, new RectangleF(184, 50, 596, 434), GraphicsUnit.Pixel);
                }
                atlas.Save(filename, ImageFormat.Png);
            }
        }
        finally
        {
            foreach (var head in heads) head?.Dispose();
        }
    }
}
