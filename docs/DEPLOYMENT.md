# Deployment guide

This guide is for the site owner. Everything here uses the GitHub website, GitHub Desktop and Windows File Explorer. You never need a terminal.

## How publishing works

1. You change files in the repository folder and push them with GitHub Desktop.
2. GitHub Actions starts by itself. It copies the `site` folder, fills in the correct web address, checks the files, and publishes the result to GitHub Pages.
3. About a minute later the live site shows your change.

The live address is `https://babatundeawo.github.io/digital-clock/`.

## One-time setup

1. On the repository page, open **Settings**, then **Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Open the **Actions** tab. Run **Deploy to GitHub Pages** if it has not started on its own (see below).

GitHub Pages on the Free plan needs a **public** repository. If the repository is private, open **Settings**, scroll to **Danger Zone**, and choose **Change repository visibility**.

## Update the site from GitHub Desktop

1. Change or replace files in the repository folder with Windows File Explorer.
2. Open GitHub Desktop. The changed files appear on the left.
3. Type a short summary in the box at the bottom left, for example `Update city list`.
4. Click **Commit to main**.
5. Click **Push origin**.

## Update a single file on the GitHub website

1. Open the file in the repository.
2. Click the pencil icon (**Edit this file**).
3. Make your change, then click **Commit changes**, then **Commit changes** again.

## Check a deployment

1. Open the **Actions** tab.
2. Click the newest run named **Deploy to GitHub Pages**.
3. A green tick means the site is live. A red cross means something failed. Click the run, then the step with the cross, to read the message. The build step lists each problem in plain words.
4. To run it again without changing anything, open the workflow, click **Run workflow**, then **Run workflow**.

## Roll back a bad change

1. Open the **Pull requests** tab, then **Closed**, and click the pull request that caused the problem.
2. Click **Revert** near the bottom of the page. GitHub prepares a new pull request.
3. Click **Create pull request**, then **Merge pull request**, then **Confirm merge**.
4. Wait for the deployment to turn green in the **Actions** tab.

If you pushed straight to `main` without a pull request, open the **Commits** page, click the three dots beside the bad commit, and choose **Revert**.

## Use a custom domain

1. Buy or choose a domain name, for example `clock.example.com`.
2. At your domain provider, add a `CNAME` record with the name `clock` that points to `babatundeawo.github.io`. For a bare domain such as `example.com`, add four `A` records instead, pointing to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`.
3. In the repository, open **Settings**, then **Pages**, type the domain under **Custom domain**, and click **Save**.
4. When GitHub finishes its check, tick **Enforce HTTPS**.

The build reads the web address from GitHub Pages, so the canonical links, sitemap and install details update by themselves after the next deployment.

## Notes on headers and search files

GitHub Pages cannot send custom HTTP headers. The Content Security Policy and referrer policy are set with `<meta>` tags in each page. Search engines read `robots.txt` only from the root of a domain, so on a `github.io/digital-clock/` address that file has no effect until you use a custom domain.
