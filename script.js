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


const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const revealSelector = [
  ".hero .eyebrow", ".hero h1", ".hero-lede", ".hero-actions", ".hero-facts",
  ".section-topline", ".project-grid > *", ".package-item", ".package-note",
  ".scope-grid > *", ".scope-item", ".security-grid > *", ".release-heading > *",
  ".release-panel", ".development-grid > *", ".footer-inner > *"
].join(",");

let revealObserver = null;
function addRevealMotion(root = document) {
  if (motionQuery.matches || !("IntersectionObserver" in window)) return;
  const nodes = root.querySelectorAll(revealSelector + ", .release-entry");
  nodes.forEach((node, index) => {
    if (node.hasAttribute("data-reveal")) return;
    node.setAttribute("data-reveal", "");
    const siblings = node.parentElement ? Array.from(node.parentElement.children) : [];
    const siblingIndex = Math.max(0, siblings.indexOf(node));
    node.style.setProperty("--reveal-delay", Math.min(siblingIndex * 85, 340) + "ms");
    revealObserver.observe(node);
  });
}

if (!motionQuery.matches && "IntersectionObserver" in window) {
  document.documentElement.classList.add("motion-ready");
  revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
  addRevealMotion();
}

let progressFrame = 0;
function updateScrollProgress() {
  if (progressFrame) return;
  progressFrame = window.requestAnimationFrame(() => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
    document.documentElement.style.setProperty("--scroll-progress", String(Math.min(1, Math.max(0, progress))));
    progressFrame = 0;
  });
}
window.addEventListener("scroll", updateScrollProgress, { passive: true });
window.addEventListener("resize", updateScrollProgress, { passive: true });
updateScrollProgress();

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
    if (revealObserver) addRevealMotion(releaseList);
  } catch {
    renderEmpty("Release feed unavailable", "GitHub could not be reached right now. You can still open the official release page.", true);
  }
}

loadReleases();


// Full-page build tour: agents trace real page elements section by section.
(() => {
  const root = document.documentElement;
  const stage = document.querySelector(".build-stage");
  const hud = document.querySelector(".build-hud");
  const label = document.querySelector(".build-hud-label");
  const state = document.querySelector(".build-hud-state");
  const progress = document.querySelector(".build-hud-track i");
  const replay = document.querySelector(".replay-build");
  const skip = document.querySelector(".skip-build");
  const trace = document.querySelector(".build-trace");
  const agents = [...document.querySelectorAll(".build-agent")];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const steps = [
    {name:"NAVIGATION",selector:".site-header .header-inner"},
    {name:"HERO / INTRO",selector:".hero .hero-inner"},
    {name:"PROJECT / PACKAGES",selector:".project-section .package-row"},
    {name:"SETTINGS / SCOPE",selector:".scope-section .scope-grid"},
    {name:"SECURITY BASELINE",selector:".security-section .protection-list"},
    {name:"RELEASES",selector:".release-section .release-panel"},
    {name:"DEVELOPMENT",selector:".development-section .development-grid"},
    {name:"FOOTER",selector:".site-footer .footer-inner"}
  ];
  let runId = 0;
  const wait = ms => new Promise(resolve => window.setTimeout(resolve, ms));

  function moveAgent(agent, x, y, duration = 520) {
    const from = agent.dataset.position ? JSON.parse(agent.dataset.position) : {x:x+90,y:y+65};
    agent.style.opacity = "1";
    const animation = agent.animate([
      {transform:`translate3d(${from.x}px,${from.y}px,0)`},
      {transform:`translate3d(${x}px,${y}px,0)`}
    ], {duration,easing:"cubic-bezier(.2,.75,.2,1)",fill:"forwards"});
    agent.dataset.position = JSON.stringify({x,y});
    return animation.finished.catch(() => {});
  }

  function paint(target) {
    document.querySelectorAll(".build-current").forEach(node => node.classList.remove("build-current"));
    target.classList.add("build-current");
    target.setAttribute("data-build-painted","");
    const rect = target.getBoundingClientRect();
    trace.style.left = Math.max(4,rect.left-7)+"px";
    trace.style.top = Math.max(4,rect.top-7)+"px";
    trace.style.width = Math.max(0,Math.min(window.innerWidth-8,rect.width+14))+"px";
    trace.style.height = Math.max(0,Math.min(window.innerHeight-8,rect.height+14))+"px";
    trace.style.opacity = "1";
  }

  async function run() {
    const id = ++runId;
    if (reduced.matches) return;
    root.classList.add("build-enabled");
    hud.hidden = false;
    agents.forEach((agent,index) => {
      agent.style.opacity = index < 4 ? "1" : "0";
      agent.dataset.position = "";
    });
    const targets = [
      document.querySelector(".site-header .header-inner"),
      document.querySelector(".hero .eyebrow"),
      document.querySelector(".hero h1"),
      document.querySelector(".hero .hero-actions"),
      document.querySelector(".project-section .project-grid"),
      ...document.querySelectorAll(".project-section .package-item, .project-section .package-note"),
      ...document.querySelectorAll(".scope-section .scope-item"),
      ...document.querySelectorAll(".security-section .protection-list > div"),
      document.querySelector(".release-section .release-panel"),
      document.querySelector(".development-section .development-grid"),
      document.querySelector(".site-footer .footer-inner")
    ].filter(Boolean);
    const total = targets.length;
    for (let index=0; index<total; index++) {
      if (id !== runId) return;
      const target = targets[index];
      const section = target.closest("section") || target.closest("header") || target.closest("footer");
      if (section) {
        const rect = section.getBoundingClientRect();
        if (rect.top < 70 || rect.bottom > window.innerHeight-100) {
          section.scrollIntoView({behavior:"smooth",block:"center"});
          await wait(520);
          if (id !== runId) return;
        }
      }
      const rect = target.getBoundingClientRect();
      const x = Math.max(8,Math.min(window.innerWidth-40,rect.left+Math.min(rect.width*.72,Math.max(30,rect.width-20))));
      const y = Math.max(8,Math.min(window.innerHeight-42,rect.top+Math.min(rect.height*.58,Math.max(18,rect.height-12))));
      const agent = agents[index % agents.length];
      label.textContent = "BUILDING / " + (target.dataset.buildName || target.tagName.toLowerCase());
      state.textContent = "ELEMENT " + String(index+1).padStart(2,"0") + " / " + String(total).padStart(2,"0");
      progress.style.transform = `scaleX(${(index+1)/total})`;
      await moveAgent(agent,x,y,460);
      paint(target);
      await wait(360);
      if (id !== runId) return;
      target.classList.remove("build-current");
    }
    if (id !== runId) return;
    label.textContent = "ADITYAOS / PAGE COMPLETE";
    state.textContent = "ALL SECTIONS BUILT";
    trace.style.opacity = "0";
    agents.forEach(agent => agent.style.opacity = "0");
    await wait(1400);
    if (id === runId) root.classList.remove("build-enabled");
  }

  function stop() {
    runId++;
    root.classList.remove("build-enabled");
    agents.forEach(agent => { agent.style.opacity="0"; agent.getAnimations().forEach(animation=>animation.cancel()); });
    trace.style.opacity="0";
    hud.hidden = true;
  }

  if (stage && hud && replay && skip && !reduced.matches) {
    hud.hidden = true;
    replay.addEventListener("click",run);
    skip.addEventListener("click",stop);
    window.addEventListener("load",()=>window.setTimeout(run,350));
    reduced.addEventListener?.("change",event=>{if(event.matches) stop();});
  }
})();
