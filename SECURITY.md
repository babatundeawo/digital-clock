# Security

Digital Clock is a static site. It has no accounts, no database and no server code, and it sends no data anywhere. Settings (hour format, seconds, time zone) are stored only in your own browser.

## Report a problem

If you find a security problem, please open a private report through the **Security** tab of this repository (**Report a vulnerability**). If that option is not available, open an issue that describes the problem without including anything sensitive.

## What this site does for safety

- A Content Security Policy and referrer policy are set with `<meta>` tags. GitHub Pages cannot send custom HTTP security headers, so headers such as `X-Frame-Options` and `Strict-Transport-Security` are not under this project's control.
- No third-party scripts, fonts or trackers are loaded.
- External links use `rel="noopener noreferrer"`.
- Workflows use the least permissions they need, and Dependabot and CodeQL run on the repository.
