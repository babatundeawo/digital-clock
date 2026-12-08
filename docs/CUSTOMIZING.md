# Customising guide

All files below are inside the `site` folder. Edit them with Notepad, then commit and push with GitHub Desktop (see [DEPLOYMENT.md](DEPLOYMENT.md)).

## Change colours

Open `assets/css/styles.css`. The colours are listed at the top under `:root`. Change the value after the colon, for example `--accent: #0A6C55;`.

| Token | Used for |
| --- | --- |
| `--accent` and `--accent-strong` | Buttons, switches, links |
| `--lcd` | The pale green display background |
| `--lcd-ink` | The lit segments and text on the display |
| `--ink` and `--ink-soft` | Main text and secondary text |

Keep text colours dark against these light backgrounds. Contrast of the shipped colours, calculated against the sky colours at every hour: main text above 9:1, secondary text at least 7:1, white on the button green 6.4:1, display ink on display background 10.9:1.

## Change the sky colours

Open `assets/js/clock.js` and find the list called `SKY`. Each line has an hour and two colours written as red, green and blue numbers between 0 and 255. Keep the colours light.

## Change the world times cities

In `assets/js/clock.js`, find the list called `CITIES`. Each line has a display name and a time zone name. Time zone names look like `Africa/Lagos`. Keep between four and eight cities.

## Change text

Page text is in `index.html`. The page title, description and social sharing text are near the top of that file.

## Change fonts

The font files are in `assets/fonts`. To use another font, add its `.woff2` or `.woff` files there, update the two `@font-face` blocks at the top of `assets/css/styles.css`, and update the font preload line in `index.html`. Use only fonts that are free for commercial use and credit them in the README.

## Replace the icons

Replace these files with new images of exactly the same names and sizes:

- `assets/icons/icon-192.png` (192 by 192)
- `assets/icons/icon-512.png` (512 by 512)
- `assets/icons/maskable-512.png` (512 by 512, keep the artwork inside the central 60 percent)
- `assets/icons/apple-touch-icon.png` (180 by 180)
- `favicon.svg` and `favicon.ico`
- `assets/og/og-image.png` (1200 by 630, shown when the link is shared)
- `assets/screenshots/wide.png` (1280 by 720) and `narrow.png` (750 by 1334)

The build checks that the manifest sizes match the real image sizes and stops with a clear message if they do not.
