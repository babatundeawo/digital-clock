<p align="center">
  <img src="site/assets/icons/icon-192.png" alt="Digital Clock logo: the digits 1 and 2 on a seven-segment display" width="96" height="96">
</p>

<h1 align="center">Digital Clock</h1>

<p align="center">A live seven-segment clock for any time zone. Full screen, installable and offline-ready.</p>

<p align="center">
  <a href="https://github.com/babatundeawo/digital-clock/actions/workflows/deploy.yml"><img src="https://github.com/babatundeawo/digital-clock/actions/workflows/deploy.yml/badge.svg" alt="Deploy status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0A6C55" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://babatundeawo.github.io/digital-clock/">Live site</a> &middot;
  <a href="docs/">Docs</a> &middot;
  <a href="https://github.com/babatundeawo/digital-clock/issues">Report an issue</a>
</p>

<p align="center">
  <img src="docs/assets/screenshot.png" alt="Digital Clock showing 10:42 on a pale green seven-segment display, with a day track and settings below" width="720">
</p>

## About

Digital Clock shows the current time as a classic LCD display. The page background drifts through a pale sky from dawn to night, and a track under the display shows how much of the day has passed in the chosen time zone. It reads your device's clock, needs no account and sends no data anywhere.

## Features

- Live time that stays aligned to the second, with an optional seconds display
- 12-hour and 24-hour formats, set from your device by default
- Any time zone supported by your browser, plus a world times list for six cities
- Full screen mode, with a keep-screen-on option where the browser supports it
- Keyboard shortcuts: `F` full screen, `H` 12 or 24 hours, `S` seconds
- A "Say the time" button that announces the time to screen readers
- Installable on Android, iPhone and desktop, and it keeps working offline
- Your choices are remembered on your device

## How to use it

Open the [live site](https://babatundeawo.github.io/digital-clock/). Change the hour format, seconds and time zone under **Clock settings**, or tap a city under **World times** to show its time on the main clock. Choose **Full screen** to use it as a desk or wall clock.

To install it, use your browser's install option, or on iPhone choose **Share**, then **Add to Home Screen** in Safari.

## Tech stack

Plain HTML, CSS and JavaScript with no frameworks and no third-party requests. The display is drawn as inline SVG. A service worker provides offline use and update prompts. The site is built and published to GitHub Pages by GitHub Actions.

## Project structure

```text
.
├── site/                  The website that gets published
│   ├── index.html         The clock page
│   ├── offline.html       Shown when a page cannot load offline
│   ├── 404.html           Shown for pages that do not exist
│   ├── sw.js              Service worker (offline and updates)
│   ├── manifest.webmanifest  Install details for phones and desktops
│   └── assets/            Styles, scripts, fonts, icons, images
├── .github/
│   ├── workflows/         Deploy, pull request check and CodeQL
│   ├── scripts/build.mjs  Builds and checks the site in GitHub Actions
│   └── dependabot.yml     Keeps workflow versions up to date
└── docs/                  Guides for running and customising the site
```

## Contributing

Suggestions and fixes are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## Security

See [SECURITY.md](SECURITY.md) to report a problem.

## License

[MIT](LICENSE)

## Credits

- [Inter](https://rsms.me/inter/) by Rasmus Andersson and the Inter Project Authors, used under the SIL Open Font License 1.1. The licence text is in `site/assets/fonts/LICENSE-Inter.txt`.
- All icons, the logo and the social image are drawn for this project.
