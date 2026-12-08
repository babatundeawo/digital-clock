# Contributing

Thanks for helping improve Digital Clock.

## Before you start

Open an issue to describe the change you have in mind, especially for anything that alters how the clock looks or behaves.

## Running it on your computer

The site has no dependencies. You need a static web server and Node.js 20 or newer.

1. Serve the `site` folder with any static server. For example: `python3 -m http.server 8080 --directory site`
2. Open `http://localhost:8080/`.
3. To run the same build and checks that GitHub Actions runs, use `node .github/scripts/build.mjs`. It writes the result to `dist/` and reports any problem it finds.

## Guidelines

- Keep the site free of third-party requests, trackers and frameworks.
- Keep every text and background colour pair at WCAG AA contrast or better.
- Respect `prefers-reduced-motion`.
- Check the clock at 320px, 768px and 1280px wide, and with the keyboard only.
- Do not add content you cannot verify.

## Pull requests

Describe what changed and why, and include a screenshot for visual changes. The pull request workflow builds the site and uploads it so you can inspect it.
