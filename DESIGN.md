# AdityaOS website design notes

## Reference
- Reference page: https://runs-on.dev/manage
- Captured with Firecrawl on 2026-12-23.
- The reference's inspected branding data identifies a dark palette, Satoshi body type, Bitcount Prop Single headings, IBM Plex Mono labels, 4px base spacing, and compact rounded controls.
- Its inspected stylesheet exposes the core color tokens: paper #101010, card #080808, rule #212121, ink #f3f3f3, muted #9c9c9c, signal #fff, flag #d97757, and blue #4d7cff.
- This site adapts those ideas for AdityaOS; it does not copy the reference's source stylesheet or brand assets.

## AdityaOS tokens
- Background: #101010
- Surface: #080808
- Divider: #212121
- Primary text: #f3f3f3
- Muted text: #9c9c9c
- Accent signal: #98ff38 for small status markers only
- Body: Satoshi
- Display: Bitcount Prop Single
- Technical labels: IBM Plex Mono
- Radius: 4px
- Layout: 1120px maximum content width, responsive single-column layout on narrow screens

## Content rules
- Describe the actual current scope: advertising ID and one consumer-suggestion user preference, with backup and restore.
- Do not imply that AdityaOS replaces Windows, builds a modified Windows image, or performs broad system optimization.
- Keep EXE and MSI release assets sourced from the official GitHub Releases API.
- State that a CI build is not equivalent to a production-tested release.

## Wallpaper
The supplied Pinterest short link could not be resolved by Firecrawl or the available page fetcher during this update. Do not point CSS at the Pinterest HTML redirect. Add the original wallpaper image to `assets/` and reference it in the desktop hero after the user supplies the image file or a direct image URL.


## Motion reference and implementation
- Reference page: https://techaditya.indevs.in/brogang
- Firecrawl capture (2026-12-24) exposed a sticky canvas hero, scroll-led manifesto reveals, a horizontally pinned project track, animated title lettering and a scroll progress indicator in the page markup. The captured screenshot URL was returned, but pixel-level screenshot inspection was not available in this pass; exact visual timing and mobile behavior are therefore not claimed.
- AdityaOS adapts the lightweight parts: IntersectionObserver reveal-ins, staggered section entrances, a top reading-progress line, a subtle ambient hero glow, and small hover feedback on interactive cards and links.
- No external animation library, canvas sequence, audio, or horizontal-scroll takeover is added. Native browser APIs keep the page lightweight and usable on phones.
- All reveal effects are disabled when the visitor requests reduced motion. Content remains visible if IntersectionObserver is unavailable.


## Cursor-built intro
- Reference: https://ravi-paribrajak.vercel.app/ (captured with Firecrawl on 2026-12-24).
- The reference markup exposes a multi-agent cursor layer, role labels, a progress HUD, and replay controls. The screenshot was not pixel-inspected, so exact path timing and visual styling are not claimed.
- AdityaOS uses six original CSS-animated cursor agents to choreograph the hero's assembly: layout, type, motion, systems, detail and release. Hero content appears in sequence and a compact progress indicator tracks the intro.
- The sequence plays once on page load, can be replayed with the hero control or the R key, and is decorative only. It does not control the real pointer, intercept clicks, or block navigation.
- The intro is disabled for visitors who request reduced motion; mobile uses fewer visible agents. No external animation library or audio is used.


## Full-page cursor build sequence
- The cursor-agent intro is a fixed overlay, not a hero-only animation.
- On first load, six labelled agents visit the navigation, hero, project/package cards, preference scope, security safeguards, live release panel, development section, and footer.
- Agents move to real element bounds; a visible trace frame follows each target while the build HUD reports the current element and progress.
- The sequence scrolls targets into view, can be replayed, and has a skip control. It does not click links or alter page content.
- Respects reduced-motion preferences and uses native CSS and browser APIs only.


## Product pages and refreshed identity
- Added static pages for comparison, downloads, security, roadmap and project overview. No server-side framework or backend is used.
- Replaced the favicon with an original AdityaOS geometric A-mark and use the same SVG in the header and footer.
- The comparison page distinguishes an installer utility (AdityaOS), an image builder (Tiny11 Builder), and two Windows Playbook projects (ReviOS and AtlasOS). Claims link to official project documentation and are not presented as independent performance benchmarks.
- The downloads page reads published release assets and SHA-256 sidecars from the AdityaOS GitHub Releases API. The Content Security Policy explicitly permits this API in `connect-src`; the prior policy blocked the browser request.
- Python build validation now checks that all required static pages and brand assets exist.
