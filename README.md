# AdityaOS Website

Official website for the AdityaOS project.

- Production domain: https://adityaos.runs-on.dev
- Source project: https://github.com/TechAdityaBRO/AdityaOS

## Cloudflare Pages

This is a static HTML/CSS/JavaScript site. No framework, package installation, or build step is required.

Connect this repository to a Cloudflare Pages project with:

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Production branch | `main` |
| Build command | *(leave blank)* |
| Build output directory | `.` |
| Root directory | *(repository root)* |

With Git integration enabled, Pages automatically deploys pushes to the production branch and can create preview deployments for pull requests.

## Custom domain

After the first successful deployment, open the Pages project in Cloudflare, go to **Custom domains**, and add `adityaos.runs-on.dev`. Follow the DNS instructions for the `runs-on.dev` zone. The zone must be accessible to the Cloudflare account managing the Pages project.

## Local preview

Run `python -m http.server 8080` from the repository root and open http://localhost:8080.

## Content accuracy

The website describes AdityaOS as an early Windows 11 customization project. It does not claim a bootable ISO or public release is available. Update release messaging only after a real build has been tested and published.

AdityaOS is an independent project and is not affiliated with Microsoft.
