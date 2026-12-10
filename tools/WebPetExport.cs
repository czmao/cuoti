using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Threading.Tasks;

static class WebPetExport
{
    static void Main(string[] args)
    {
        PetProjection.ExportWebPet(args[0]);
        if (args.Length > 1) PetProjection.ExportChallengeCat(args[1]);
        if (args.Length > 2) PetProjection.ExportSubjectCat(args[2]);
    }
}

static partial class PetProjection
{
    static double FeedingEar(double time, double delay)
    {
        double phase = Clamp((time - delay) / .65, 0, 1);
        return .14 * Math.Sin(Math.PI * phase) * Math.Sin(2.6 * Math.PI * phase);
    }

    static P TurnWebHead(P p)
    {
        var pivot = new P(0, -25.7, -22);
        return pivot + RotateX((p - pivot) * .94, .035);
    }

    static Canvas WebHead(double time)
    {
        var c = new Canvas(true);

        Ear(c, -1, FeedingEar(time, .08), TurnWebHead);
        Ear(c, 1, FeedingEar(time, .15), TurnWebHead);
        Loft(c, Head, p => TurnWebHead(Skull(p)));
        return c;
    }

    static Canvas FeedingHead(double time)
    {
        var c = WebHead(time);
        double blinkPhase = Clamp((time - .15) / .43, 0, 1);
        double blink = Math.Pow(Math.Sin(blinkPhase * Math.PI), 2);
        double open = 1 - .98 * blink;
        DrawEye(c, -9.1, TurnWebHead, open);
        DrawEye(c, 9.1, TurnWebHead, open);
        DrawWhiskers(c, TurnWebHead, 0, 0);
        return c;
    }

    public static void ExportChallengeCat(string filename)
    {
        Size = 960;
        var c = WebHead(0);
        foreach (double x in new[] { -9.1, 9.1 })
        {
            EyeSurface(c, (u, v) => TurnWebHead(Face(x + 6.15 * u, -34.5 + 4.9 * v, .22 + .92 * Dome(u, v))),
                (u, v) => 0xc1c1c1);
            EyeSurface(c, (u, v) => TurnWebHead(Face(x + 1.7 * u, -34.9 + 3.65 * v, 1.3 + .28 * Dome(u, v))),
                (u, v) => Ink);
        }
        // The model's original strokes are thinner than one pixel in the toolbar.
        foreach (double offset in new[] { -.48, 0, .48 })
            DrawWhiskers(c, p => TurnWebHead(p) + new P(0, offset, 0), 0, 0);

        using (var head = c.Image())
        using (var icon = new Bitmap(144, 104, PixelFormat.Format32bppArgb))
        using (var graphics = Graphics.FromImage(icon))
        using (var colors = new ImageAttributes())
        {
            // Map the model's red channel from dark fur to white face whiskers, preserving transparency.
            const float fur = (Ink >> 16) / 255f, whisker = 251f / 255f;
            const float green = (1 - 225f / 255f) / (whisker - fur);
            const float blue = (1 - 140f / 255f) / (whisker - fur);
            colors.SetColorMatrix(new ColorMatrix(new[] {
                new[] { 0f, green, blue, 0f, 0f },
                new[] { 0f, 0f, 0f, 0f, 0f },
                new[] { 0f, 0f, 0f, 0f, 0f },
                new[] { 0f, 0f, 0f, 1f, 0f },
                new[] { 1f, 1 - whisker * green, 1 - whisker * blue, 0f, 1f }
            }));
            graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
            graphics.DrawImage(head, new Rectangle(0, 0, icon.Width, icon.Height),
                184, 50, 596, 434, GraphicsUnit.Pixel, colors);
            icon.Save(filename, ImageFormat.Png);
        }
    }

    public static void ExportSubjectCat(string filename)
    {
        Size = 960;
        var crop = new Rectangle(250, 67, 464, 368);
        using (var head = WebHead(0).Image())
        using (var outline = new Bitmap(crop.Width / 4, crop.Height / 4, PixelFormat.Format32bppArgb))
        using (var graphics = Graphics.FromImage(outline))
        {
            graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
            graphics.DrawImage(head, new Rectangle(0, 0, outline.Width, outline.Height), crop, GraphicsUnit.Pixel);
            outline.Save(filename, ImageFormat.Png);
        }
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
