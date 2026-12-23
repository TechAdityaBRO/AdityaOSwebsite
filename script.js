const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#site-nav");
if (menuButton && navigation) {
  menuButton.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!open));
    menuButton.setAttribute("aria-label", open ? "Open navigation" : "Close navigation");
    navigation.classList.toggle("open", !open);
  });
  navigation.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation");
    navigation.classList.remove("open");
  }));
}
const year = document.querySelector("#year");
if (year) year.textContent = String(new Date().getFullYear());

const releaseList = document.querySelector("#release-list");
const releasesUrl = "https://api.github.com/repos/TechAdityaBRO/AdityaOS/releases?per_page=8";
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
async function loadReleases() {
  if (!releaseList) return;
  try {
    const response = await fetch(releasesUrl, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error("Release feed is unavailable");
    const releases = await response.json();
    const published = releases.filter(release => !release.draft && !release.prerelease);
    if (!published.length) return;
    releaseList.innerHTML = published.map(release => {
      const assets = (release.assets || []).filter(asset => /\.iso$/i.test(asset.name));
      const checksum = (release.assets || []).filter(asset => /sha256|checksum/i.test(asset.name));
      const date = new Date(release.published_at || release.created_at);
      const dateLabel = Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
      const downloads = assets.length
        ? assets.map(asset => `<a class="release-download" href="${escapeHtml(asset.browser_download_url)}" rel="noopener">Download ISO <span>${escapeHtml(asset.name)}</span> ↗</a>`).join("")
        : '<span class="release-no-iso">No ISO asset attached to this release</span>';
      const checksumLinks = checksum.map(asset => `<a class="release-checksum" href="${escapeHtml(asset.browser_download_url)}" rel="noopener">SHA-256 checksum ↗</a>`).join("");
      return `<article class="release-entry"><div class="release-entry-top"><span class="release-tag">${escapeHtml(release.tag_name)}</span><time>${escapeHtml(dateLabel)}</time></div><h3>${escapeHtml(release.name || release.tag_name)}</h3><p>${escapeHtml((release.body || "AdityaOS release. See GitHub for release notes.").slice(0, 240))}</p><div class="release-actions">${downloads}${checksumLinks}<a class="release-notes" href="${escapeHtml(release.html_url)}" rel="noopener">Release notes ↗</a></div></article>`;
    }).join("");
  } catch {
    releaseList.innerHTML = '<div class="release-empty"><span class="release-icon">↗</span><div><strong>Release list couldn’t load right now</strong><p>You can always check the official GitHub Releases page directly.</p></div><a class="release-state" href="https://github.com/TechAdityaBRO/AdityaOS/releases">OPEN RELEASES ↗</a></div>';
  }
}
loadReleases();