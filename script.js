const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#site-nav");

if (menuButton && navigation) {
  menuButton.addEventListener("click", () => {
    const expanded = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!expanded));
    menuButton.setAttribute("aria-label", expanded ? "Open navigation" : "Close navigation");
    navigation.classList.toggle("open", !expanded);
  });

  navigation.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Open navigation");
      navigation.classList.remove("open");
    });
  });
}

const year = document.querySelector("#year");
if (year) year.textContent = String(new Date().getFullYear());

const releaseList = document.querySelector("#release-list");
const releasesUrl = "https://api.github.com/repos/TechAdityaBRO/AdityaOS/releases?per_page=8";

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);

function renderEmpty(title, message, link = false) {
  if (!releaseList) return;
  releaseList.innerHTML = `<div class="release-empty"><span class="empty-symbol">↓</span><div><strong>${escapeHtml(title)}</strong><p>${escapeHtml(message)}</p></div>${link ? '<a class="release-notes" href="https://github.com/TechAdityaBRO/AdityaOS/releases" target="_blank" rel="noreferrer">Open releases ↗</a>' : ""}</div>`;
}

async function loadReleases() {
  if (!releaseList) return;
  try {
    const response = await fetch(releasesUrl, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error("GitHub API request failed");
    const releases = await response.json();
    const published = releases.filter(release => !release.draft);

    if (!published.length) {
      renderEmpty("No published installer release yet", "The release panel updates automatically when the AdityaOS repository publishes a release.", true);
      return;
    }

    releaseList.innerHTML = published.map(release => {
      const assets = Array.isArray(release.assets) ? release.assets : [];
      const installers = assets.filter(asset => /\.(exe|msi)$/i.test(asset.name));
      const checksums = assets.filter(asset => /sha256|checksum/i.test(asset.name));
      const date = new Date(release.published_at || release.created_at);
      const dateLabel = Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

      const downloads = installers.length ? installers.map(asset => {
        const kind = /\.msi$/i.test(asset.name) ? "MSI installer" : "EXE installer";
        const size = Number.isFinite(asset.size) ? ` · ${(asset.size / 1048576).toFixed(1)} MB` : "";
        return `<a class="release-download" href="${escapeHtml(asset.browser_download_url)}" target="_blank" rel="noreferrer">${kind}<span>${escapeHtml(asset.name)}${size} ↗</span></a>`;
      }).join("") : '<span class="release-no-installer">No EXE or MSI attached to this release</span>';

      const checksumLinks = checksums.map(asset =>
        `<a class="release-checksum" href="${escapeHtml(asset.browser_download_url)}" target="_blank" rel="noreferrer">${escapeHtml(asset.name)} ↗</a>`
      ).join("");

      const type = release.prerelease ? "PRE-RELEASE" : "STABLE";
      const notes = (release.body || "AdityaOS installer release. Open GitHub for release details.").slice(0, 280);

      return `<article class="release-entry">
        <div class="release-entry-top"><span class="release-tag">${escapeHtml(release.tag_name)}</span><time>${escapeHtml(dateLabel)}</time><span class="release-kind">${type}</span></div>
        <h3>${escapeHtml(release.name || release.tag_name)}</h3>
        <p>${escapeHtml(notes)}</p>
        <div class="release-actions">${downloads}${checksumLinks}<a class="release-notes" href="${escapeHtml(release.html_url)}" target="_blank" rel="noreferrer">Release notes ↗</a></div>
      </article>`;
    }).join("");
  } catch {
    renderEmpty("Release feed unavailable", "GitHub could not be reached right now. You can still open the official release page.", true);
  }
}

loadReleases();
