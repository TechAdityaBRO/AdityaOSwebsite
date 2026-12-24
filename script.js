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

// Dedicated downloads page: render only assets attached to published releases.
async function loadDownloadPage() {
  const latestNode = document.querySelector("#latest-release");
  const historyNode = document.querySelector("#download-release-list");
  if (!latestNode && !historyNode) return;
  const empty = '<p class="loading-state">No published releases are currently available. Check the official GitHub release page.</p>';
  try {
    const response = await fetch(releasesUrl, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error("GitHub release request failed");
    const releases = (await response.json()).filter(release => !release.draft);
    if (!releases.length) {
      if (latestNode) latestNode.innerHTML = empty;
      if (historyNode) historyNode.innerHTML = empty;
      return;
    }
    const renderAssets = release => {
      const assets = Array.isArray(release.assets) ? release.assets : [];
      const installers = assets.filter(asset => /\\.(exe|msi)$/i.test(asset.name));
      const checksums = assets.filter(asset => /sha256|checksum/i.test(asset.name));
      const links = installers.map(asset => {
        const kind = /\\.msi$/i.test(asset.name) ? "MSI" : "EXE";
        return '<a href="' + escapeHtml(asset.browser_download_url) + '" target="_blank" rel="noreferrer">Download ' + kind + ' · ' + escapeHtml(asset.name) + '</a>';
      });
      checksums.forEach(asset => links.push('<a href="' + escapeHtml(asset.browser_download_url) + '" target="_blank" rel="noreferrer">SHA-256 · ' + escapeHtml(asset.name) + '</a>'));
      if (!links.length) links.push('<a href="' + escapeHtml(release.html_url) + '" target="_blank" rel="noreferrer">Open release page · no installer assets</a>');
      return links.join("");
    };
    const latest = releases[0];
    if (latestNode) {
      const date = new Date(latest.published_at || latest.created_at);
      const dateText = Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"});
      latestNode.innerHTML = '<div class="latest-release-top"><span>' + escapeHtml(latest.tag_name) + '</span><span>' + escapeHtml(dateText) + '</span><span>' + (latest.prerelease ? "PRE-RELEASE" : "STABLE RELEASE") + '</span></div><h2>' + escapeHtml(latest.name || latest.tag_name) + '</h2><p>' + escapeHtml((latest.body || "AdityaOS installer release.").slice(0,420)) + '</p><div class="latest-release-actions">' + renderAssets(latest) + '<a href="' + escapeHtml(latest.html_url) + '" target="_blank" rel="noreferrer">Release notes ↗</a></div>';
    }
    if (historyNode) {
      historyNode.innerHTML = releases.map(release => {
        const date = new Date(release.published_at || release.created_at);
        const dateText = Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"});
        return '<article class="download-release-entry"><div class="download-release-meta"><span>' + escapeHtml(release.tag_name) + '</span><span>' + escapeHtml(dateText) + '</span><span>' + (release.prerelease ? "PRE-RELEASE" : "STABLE") + '</span></div><h3>' + escapeHtml(release.name || release.tag_name) + '</h3><p>' + escapeHtml((release.body || "AdityaOS installer release.").slice(0,360)) + '</p><div class="download-release-actions">' + renderAssets(release) + '<a href="' + escapeHtml(release.html_url) + '" target="_blank" rel="noreferrer">Release notes ↗</a></div></article>';
      }).join("");
    }
  } catch {
    if (latestNode) latestNode.innerHTML = empty;
    if (historyNode) historyNode.innerHTML = empty;
  }
}
loadDownloadPage();


// Design crew with real typewriter rendering; manual scrolling always takes control.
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
  if (!stage || !hud || !label || !progress || !replay || !skip || !trace || !agents.length) return;

  const selection = document.createElement("span");
  selection.className = "build-selection";
  selection.setAttribute("aria-hidden", "true");
  selection.innerHTML = "<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>";
  const clickFx = document.createElement("span");
  clickFx.className = "build-click";
  clickFx.setAttribute("aria-hidden", "true");
  const typingCaret = document.createElement("span");
  typingCaret.className = "build-typing-caret";
  typingCaret.setAttribute("aria-hidden", "true");
  stage.append(selection, clickFx, typingCaret);

  let steps = [];
  let planReady = false;
  let pageLoaded = false;
  fetch("/assets/crew-plan.json", { headers: { Accept: "application/json" } })
    .then(response => {
      if (!response.ok) throw new Error("Design plan unavailable");
      return response.json();
    })
    .then(plan => {
      if (!Array.isArray(plan.steps) || !plan.steps.length) throw new Error("Invalid design plan");
      steps = plan.steps;
      planReady = true;
      replay.disabled = false;
      if (pageLoaded) window.setTimeout(run, 450);
    })
    .catch(() => {
      label.textContent = "DESIGN PLAN UNAVAILABLE";
      if (state) state.textContent = "REPLAY DISABLED";
      replay.disabled = true;
    });
  let runId = 0;
  const wait = ms => new Promise(resolve => window.setTimeout(resolve, ms));
  const clamp = (value,min,max) => Math.max(min,Math.min(max,value));

  function move(agent,x,y,duration=400) {
    const from=agent._point || {x:x+70,y:y+45};
    agent.style.opacity="1";
    const animation=agent.animate([
      {transform:`translate3d(${from.x}px,${from.y}px,0)`},
      {transform:`translate3d(${x}px,${y}px,0)`}
    ],{duration,easing:"cubic-bezier(.2,.75,.2,1)",fill:"forwards"});
    agent._point={x,y};
    return animation.finished.catch(()=>{});
  }

  async function click(agent,x,y,id) {
    if(id!==runId)return;
    clickFx.style.left=x+"px"; clickFx.style.top=y+"px";
    clickFx.classList.remove("is-clicking"); void clickFx.offsetWidth;
    clickFx.classList.add("is-clicking");
    const animation=agent.animate([
      {transform:`translate3d(${x}px,${y}px,0) scale(1)`},
      {transform:`translate3d(${x}px,${y}px,0) scale(.72)`},
      {transform:`translate3d(${x}px,${y}px,0) scale(1)`}
    ],{duration:260,easing:"ease-out"});
    await animation.finished.catch(()=>{});
  }

  async function typeText(target,agent,id) {
    const walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT,{
      acceptNode(node){return node.nodeValue.trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;}
    });
    const nodes=[];
    while(walker.nextNode()) nodes.push({node:walker.currentNode,full:walker.currentNode.nodeValue});
    if(!nodes.length)return;
    nodes.forEach(item=>item.node.nodeValue="");
    typingCaret.style.display="block";
    const rect=target.getBoundingClientRect();
    typingCaret.style.left=clamp(rect.left+rect.width*.18,4,innerWidth-12)+"px";
    typingCaret.style.top=clamp(rect.top+rect.height*.72,4,innerHeight-16)+"px";
    for(const item of nodes) {
      for(let i=0;i<item.full.length;i++) {
        if(id!==runId) {
          nodes.forEach(rest=>{rest.node.nodeValue=rest.full;});
          typingCaret.style.display="none";
          return;
        }
        item.node.nodeValue=item.full.slice(0,i+1);
        if(i%2===0) await wait(27);
      }
    }
    typingCaret.style.display="none";
  }

  async function resizeTarget(target,rect,agent,id) {
    if(id!==runId)return;
    const left=clamp(rect.left-5,5,innerWidth-20), top=clamp(rect.top-5,5,innerHeight-20);
    const width=clamp(rect.width+10,24,innerWidth-left-5), height=clamp(rect.height+10,24,innerHeight-top-5);
    selection.style.left=left+"px"; selection.style.top=top+"px";
    selection.style.width="18px"; selection.style.height="18px";
    selection.classList.add("is-visible");
    await wait(70); if(id!==runId)return;
    const startX=clamp(left-8,4,innerWidth-24), startY=clamp(top-8,4,innerHeight-24);
    const endX=clamp(left+width-8,4,innerWidth-24), endY=clamp(top+height-8,4,innerHeight-24);
    await move(agent,startX,startY,180);
    if(id!==runId)return;
    // Simulate a held pointer dragging the lower-right resize handle.
    const drag=agent.animate([
      {transform:`translate3d(${startX}px,${startY}px,0) scale(1)`},
      {transform:`translate3d(${endX}px,${endY}px,0) scale(.78)`},
      {transform:`translate3d(${endX}px,${endY}px,0) scale(1)`}
    ],{duration:420,easing:"cubic-bezier(.2,.75,.2,1)",fill:"forwards"});
    const grow=selection.animate([{width:"18px",height:"18px"},{width:width+"px",height:height+"px"}],
      {duration:420,easing:"cubic-bezier(.2,.75,.2,1)",fill:"forwards"});
    await Promise.all([drag.finished.catch(()=>{}),grow.finished.catch(()=>{})]);
    if(id!==runId)return;
    await click(agent,endX,endY,id);
    for(const [x,y] of [[left,top+height],[left+width,top]]) {
      if(id!==runId)return;
      const px=clamp(x-8,4,innerWidth-24), py=clamp(y-8,4,innerHeight-24);
      await move(agent,px,py,210); await click(agent,px,py,id);
    }
    target.animate([{filter:"brightness(1.15)"},{filter:"none"}],{duration:360,easing:"ease-out"});
  }

  async function run() {
    if(reduced.matches || !planReady)return;
    const id=++runId;
    root.classList.add("build-enabled");
    hud.hidden=false;
    selection.classList.remove("is-visible");
    agents.forEach((agent,index)=>{agent.style.opacity=index<4?"1":"0";agent._point=null;agent.getAnimations().forEach(a=>a.cancel());});
    const targets=steps.map(step=>({...step,target:document.querySelector(step.selector)}))
      .filter(item=>item.target);
    let completed=0;
    for(const item of targets) {
      if(id!==runId)return;
      const rect=item.target.getBoundingClientRect();
      // Never auto-scroll the visitor. Only animate elements currently on screen.
      if(rect.bottom<80 || rect.top>innerHeight-90)continue;
      const index=completed++;
      const agent=agents[index%agents.length];
      const x=clamp(rect.left+rect.width*.18,8,innerWidth-30);
      const y=clamp(rect.top+rect.height*.2,8,innerHeight-35);
      label.textContent="DESIGNING / "+item.name;
      if(state)state.textContent="ACTION "+String(completed).padStart(2,"0")+" / "+String(targets.length).padStart(2,"0");
      progress.style.transform=`scaleX(${completed/targets.length})`;
      await move(agent,x,y);
      if(id!==runId)return;
      await click(agent,x,y,id);
      const typeTarget = item.typeSelector === ":self" ? item.target :
        (item.typeSelector ? item.target.querySelector(item.typeSelector) : null);
      if(typeTarget) {
        label.textContent="TYPING / "+item.name;
        await typeText(typeTarget,agent,id);
      }
      if(id!==runId)return;
      await resizeTarget(item.target,rect,agent,id);
      if(id!==runId)return;
      await wait(120);
      selection.classList.remove("is-visible");
    }
    if(id!==runId)return;
    label.textContent=completed?"DESIGN PASS COMPLETE":"SCROLL TO A SECTION, THEN REPLAY";
    if(state)state.textContent=completed?"TYPED · CLICKED · RESIZED":"READY";
    agents.forEach(agent=>agent.style.opacity="0");
    await wait(900);
    if(id===runId)stop(false);
  }

  function stop(hideHud=true) {
    runId++;
    root.classList.remove("build-enabled");
    agents.forEach(agent=>{agent.style.opacity="0";agent.getAnimations().forEach(a=>a.cancel());});
    selection.classList.remove("is-visible");
    clickFx.classList.remove("is-clicking");
    typingCaret.style.display="none";
    if(hideHud)hud.hidden=true;
  }

  function takeScrollControl() {
    if(root.classList.contains("build-enabled")) stop();
    // Once the visitor starts browsing, remove scroll-triggered entrance effects.
    root.classList.remove("motion-ready");
    document.querySelectorAll("[data-reveal]").forEach(node=>node.classList.add("is-visible"));
  }

  hud.hidden=true;
  replay.disabled = true;
  replay.addEventListener("click",run);
  skip.addEventListener("click",stop);
  window.addEventListener("wheel",takeScrollControl,{passive:true});
  window.addEventListener("touchstart",takeScrollControl,{passive:true});
  window.addEventListener("keydown",event=>{
    if(["ArrowDown","ArrowUp","PageDown","PageUp"," ","Home","End"].includes(event.key))takeScrollControl();
  });
  window.addEventListener("scroll",()=>{
    if(root.classList.contains("build-enabled")) stop();
  },{passive:true});
  window.addEventListener("load",()=>{pageLoaded=true;if(planReady)window.setTimeout(run,450);},{once:true});
  reduced.addEventListener?.("change",event=>{if(event.matches)stop();});
})();
