#!/usr/bin/env node
/* Sync the public agent roster into this static site.
   - Pulls active agents from the live Hub feed
   - Writes data/roster.json so first paint does not wait on Apps Script
   - Generates /<firstnamelastname>/ and /agents/<slug>/ pages (HTTP 200)
   - Optimizes oversized local photos to WebP with a JPEG/PNG fallback
   - Rewrites sitemap.xml and robots.txt
   Safe to run for every future agent. Hidden review accounts stay off the site. */

import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://www.enesmarealty.com";
const FEED_CFG = path.join(ROOT, "data/roster-feed.json");
const ROSTER_PATH = path.join(ROOT, "data/roster.json");
const PHOTO_DIR = path.join(ROOT, "assets/agents");
const AUTO_CARD_DIR = path.join(PHOTO_DIR, "link-cards");
const MAX_PHOTO_BYTES = 180 * 1024;
const MAX_PHOTO_SIDE = 900;

const ASSET_V = {
  agents: "22",
  siteJs: "20",
  siteCss: "20",
  idxCss: "14",
  idxConfig: "5",
  idxCore: "17",
  idxLead: "1",
  idxAgent: "12"
};

const PUBLIC_PAGES = [
  { loc: "/", changefreq: "daily", priority: "1.0" },
  { loc: "/homes/", changefreq: "hourly", priority: "0.9" },
  { loc: "/buy/", changefreq: "monthly", priority: "0.7" },
  { loc: "/sell/", changefreq: "monthly", priority: "0.7" },
  { loc: "/refinance/", changefreq: "monthly", priority: "0.6" },
  { loc: "/join/", changefreq: "monthly", priority: "0.7" },
  { loc: "/agents/", changefreq: "daily", priority: "0.8" },
  { loc: "/contact/", changefreq: "monthly", priority: "0.7" }
];

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); }
  catch (e) { return fallback; }
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

function isHidden(agent) {
  const slug = String(agent.slug || "").trim().toLowerCase();
  const name = String(agent.name || "");
  const email = String(agent.email || "").trim().toLowerCase();
  if (slug === "play-reviewer") return true;
  if (/play\s*reviewer/i.test(name)) return true;
  if (/@mail\.grokbot\.com$/i.test(email)) return true;
  if (email.indexOf("enesma+reviewer@") === 0) return true;
  return false;
}

function cleanKey(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function displayRole(agent) {
  const slug = String(agent.slug || "").trim().toLowerCase();
  const name = String(agent.name || "");
  const role = String(agent.role || agent.title || "");
  if (slug === "enrique-esparza" || /enrique\s+esparza/i.test(name)) return "Broker";
  if (/broker associate/i.test(role)) return "Broker Associate";
  return "Realtor";
}

function languagesOf(raw) {
  const out = ["English"];
  const seen = { english: true };
  const list = Array.isArray(raw) ? raw : String(raw || "").split(/[,;/|]+/);
  list.forEach((lang) => {
    const value = String(lang || "").replace(/\s+/g, " ").trim();
    const key = value.toLowerCase();
    if (!value || seen[key]) return;
    seen[key] = true;
    out.push(value);
  });
  return out;
}

function bioHtmlFromText(text) {
  return String(text || "").replace(/\r\n/g, "\n").split(/\n\s*\n/).map((part) => {
    const trimmed = part.trim();
    if (!trimmed) return "";
    return "<p>" + trimmed.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>") + "</p>";
  }).filter(Boolean).join("\n");
}

function asList(data) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  const body = data.data && typeof data.data === "object" ? data.data : data;
  if (Array.isArray(body)) return body;
  if (Array.isArray(body.agents)) return body.agents;
  if (Array.isArray(data.agents)) return data.agents;
  return [];
}

async function fetchFeed(url) {
  const headers = { Accept: "application/json" };
  let res = await fetch(url, { headers, redirect: "follow" });
  if (!res.ok) {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8", Accept: "application/json" },
      body: '{"action":"publicAgents"}',
      redirect: "follow"
    });
  }
  if (!res.ok) throw new Error("feed-" + res.status);
  return res.json();
}

function localPhotoName(agent) {
  const slug = String(agent.slug || "");
  const candidates = [
    slug + ".webp", slug + ".jpg", slug + ".png",
    slug.replace(/-/g, "") + ".webp"
  ];
  if (slug === "enrique-esparza") candidates.unshift("enrique.webp", "enrique.jpg");
  const jpg = slug + ".jpg";
  if (fs.existsSync(path.join(PHOTO_DIR, slug + ".webp"))) return slug + ".webp";
  if (fs.existsSync(path.join(PHOTO_DIR, jpg))) return jpg;
  for (const name of candidates) {
    if (fs.existsSync(path.join(PHOTO_DIR, name))) return name;
  }
  return "";
}

function preferLocalPhoto(agent) {
  const local = localPhotoName(agent);
  if (local) {
    const webp = local.replace(/\.(png|jpe?g)$/i, ".webp");
    if (fs.existsSync(path.join(PHOTO_DIR, webp))) return "assets/agents/" + webp;
    return "assets/agents/" + local;
  }
  const url = String(agent.photoUrl || agent.img || "").trim();
  const match = url.match(/\/assets\/agents\/([^/?#]+)$/i);
  if (match) {
    const file = match[1];
    const webp = file.replace(/\.(png|jpe?g)$/i, ".webp");
    if (fs.existsSync(path.join(PHOTO_DIR, webp))) return "assets/agents/" + webp;
    if (fs.existsSync(path.join(PHOTO_DIR, file))) return "assets/agents/" + file;
  }
  return url;
}

function which(cmd) {
  const probe = spawnSync("which", [cmd], { encoding: "utf8" });
  return probe.status === 0 ? probe.stdout.trim() : "";
}

function optimizePhoto(file) {
  if (!file || !fs.existsSync(file)) return;
  const stat = fs.statSync(file);
  const ext = path.extname(file).toLowerCase();
  if (![".png", ".jpg", ".jpeg", ".webp"].includes(ext)) return;
  const destWebp = file.replace(/\.(png|jpe?g|webp)$/i, ".webp");
  const oversized = stat.size > MAX_PHOTO_BYTES;
  if (!oversized && fs.existsSync(destWebp) && ext === ".webp") return;
  const py = `
from PIL import Image
from pathlib import Path
src = Path(${JSON.stringify(file)})
im = Image.open(src)
im = im.convert("RGBA") if im.mode in ("P","RGBA","LA") else im.convert("RGB")
w,h = im.size
scale = min(1.0, ${MAX_PHOTO_SIDE} / max(w,h))
if scale < 1:
    im = im.resize((max(1, round(w*scale)), max(1, round(h*scale))), Image.Resampling.LANCZOS)
webp = src.with_suffix(".webp")
im.save(webp, "WEBP", quality=82, method=6)
if src.suffix.lower() in (".jpg", ".jpeg"):
    im.convert("RGB").save(src, "JPEG", quality=84, optimize=True, progressive=True)
elif src.suffix.lower() == ".png":
    im.save(src, "PNG", optimize=True)
print(webp, webp.stat().st_size)
`;
  const run = spawnSync("python3", ["-c", py], { encoding: "utf8" });
  if (run.status !== 0) {
    console.warn("photo optimize skipped for", file, run.stderr || run.stdout);
  }
}

async function downloadPhoto(url, slug) {
  if (!/^https?:\/\//i.test(url)) return "";
  if (/enesmarealty\.com\/assets\/agents\//i.test(url)) return "";
  try {
    const res = await fetch(url, { redirect: "follow" });
    if (!res.ok) return "";
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 32) return "";
    fs.mkdirSync(PHOTO_DIR, { recursive: true });
    const type = String(res.headers.get("content-type") || "");
    const ext = type.includes("png") ? ".png" : type.includes("webp") ? ".webp" : ".jpg";
    const dest = path.join(PHOTO_DIR, slug + ext);
    fs.writeFileSync(dest, buf);
    optimizePhoto(dest);
    const webp = path.join(PHOTO_DIR, slug + ".webp");
    return fs.existsSync(webp) ? "assets/agents/" + slug + ".webp" : "assets/agents/" + slug + ext;
  } catch (e) {
    console.warn("photo download failed", slug, e.message);
    return "";
  }
}

function mergeAgent(raw, previous) {
  const slug = String(raw.slug || "").trim().toLowerCase();
  const name = String(raw.name || "").trim();
  if (!slug || !name) return null;
  const prev = previous || {};
  const bioHtml = (typeof raw.bioHtml === "string" && raw.bioHtml.trim())
    ? raw.bioHtml
    : (typeof raw.bio === "string" && raw.bio.trim())
      ? bioHtmlFromText(raw.bio)
      : (prev.bioHtml || "");
  const socialSrc = Array.isArray(raw.links) ? raw.links : (Array.isArray(raw.social) ? raw.social : (prev.social || []));
  const social = socialSrc.map((item) => ({
    label: String((item && item.label) || "Link").trim() || "Link",
    href: String((item && item.href) || "").trim()
  })).filter((item) => /^https?:\/\//i.test(item.href));
  return {
    id: String(raw.id || prev.id || ""),
    slug,
    name,
    role: displayRole({ slug, name, role: raw.title || raw.role || prev.role }),
    phone: String(raw.phone || prev.phone || ""),
    email: String(raw.email || prev.email || ""),
    web: String(raw.website || raw.web || prev.web || ""),
    webLabel: String(raw.websiteLabel || raw.webLabel || prev.webLabel || ""),
    dre: String(raw.dre || prev.dre || ""),
    img: preferLocalPhoto({ ...raw, slug, img: raw.photoUrl || raw.img || prev.img }),
    languages: languagesOf(raw.languages || prev.languages),
    social,
    badges: Array.isArray(raw.badges) ? raw.badges : (prev.badges || []),
    bioHtml,
    updatedAt: String(raw.updatedAt || prev.updatedAt || "")
  };
}

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  const ten = digits.length === 11 && digits.charAt(0) === "1" ? digits.slice(1) : digits;
  if (ten.length === 10) return ten.slice(0, 3) + "." + ten.slice(3, 6) + "." + ten.slice(6);
  return String(phone || "");
}

function telHref(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 10) return "tel:+1" + digits;
  if (digits.length === 11 && digits.charAt(0) === "1") return "tel:+" + digits;
  return digits ? "tel:+" + digits : "";
}

function pageHref(agent) {
  return cleanKey(agent.name) || cleanKey(agent.slug);
}

function photoAbs(agent) {
  const img = String(agent.img || "");
  if (/^https?:\/\//i.test(img)) return img.replace(/\.(png|jpe?g)(\?|$)/i, ".webp$2");
  if (!img) return SITE + "/assets/scenic-socal.jpg";
  return SITE + "/" + img.replace(/^\//, "");
}

function agentPageHtml(agent, depth) {
  const root = depth === 2 ? "../../" : "../";
  const clean = pageHref(agent);
  const canonical = SITE + "/" + clean + "/";
  const role = displayRole(agent);
  const phone = formatPhone(agent.phone);
  const desc = [role, phone ? "Direct " + phone : "", agent.dre ? "DRE# " + agent.dre : ""]
    .filter(Boolean).join(". ") + ".";
  // Link previews: use the branded 1200x630 agent card when one exists for this agent,
  // otherwise the branded "Our Agents" card. (Texting apps do not run JavaScript, so
  // these tags must be in the served HTML.)
  const cardSlug = String(agent.slug || "").toLowerCase();
  const cardName = "link-agent-" + cardSlug + "-2026.jpg";
  const cardRel = ["assets/link-previews/", "assets/agents/link-cards/"]
    .map((dir) => dir + cardName)
    .find((rel) => cardSlug && fs.existsSync(path.join(ROOT, rel)));
  const photoImage = photoAbs(agent);
  const ogImage = SITE + "/" + (cardRel || "assets/link-previews/link-our-agents-2026.jpg");
  const ogAlt = cardRel
    ? agent.name + ", " + role + ", with the ENESMA Realty logo"
    : "ENESMA Realty logo over a modern building, with the words Our Agents";
  const tel = telHref(agent.phone);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="preload" as="script" href="${root}js/agents.js?v=${ASSET_V.agents}">
  <link rel="preload" as="script" href="${root}js/site.js?v=${ASSET_V.siteJs}">
  <title>${esc(agent.name)} · ENESMA Realty</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="theme-color" content="#000007">
  <link rel="canonical" href="${canonical}">
  <link rel="icon" href="${root}favicon-32.png" sizes="32x32" type="image/png">
  <link rel="apple-touch-icon" href="${root}apple-touch-icon.png">
  <meta property="og:title" content="${esc(agent.name)} · ENESMA Realty">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${esc(ogImage)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(ogAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(agent.name)} · ENESMA Realty">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="${esc(ogImage)}">
  <link rel="stylesheet" href="${root}css/site.css?v=${ASSET_V.siteCss}">
  <link rel="stylesheet" href="${root}css/idx.css?v=${ASSET_V.idxCss}">
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: agent.name,
    url: canonical,
    image: photoImage,
    telephone: agent.phone || undefined,
    email: agent.email || undefined,
    jobTitle: role,
    worksFor: { "@type": "Organization", name: "ENESMA Realty", url: SITE + "/" }
  })}</script>
</head>
<body class="idx-page" data-page="agents" data-root="${root}" data-agent="${esc(agent.slug)}">
  <a class="skip" href="#main">Skip to content</a>
  <div id="site-header"></div>
  <noscript>
  <div class="noscript-foot">
    <img src="${root}assets/eho-white.png" alt="Equal Housing Opportunity" width="421" height="446">
    <span>DRE# 02452262</span>
  </div>
</noscript>
  <main id="main">
    <noscript>
      <section class="page-body agent-layout">
        <div class="shell">
          <h1 class="agent-name">${esc(agent.name)}</h1>
          <p class="agent-role">${esc(role.toUpperCase())}${agent.dre ? " · DRE# " + esc(agent.dre) : ""}</p>
          <p class="agent-contact">
            ${tel ? `<a href="${esc(tel)}">${esc(phone)}</a>` : ""}
            ${agent.email ? `<a href="mailto:${esc(agent.email)}">${esc(agent.email)}</a>` : ""}
          </p>
        </div>
      </section>
    </noscript>
  </main>
  <div id="idx-page-disclaimer" class="idx-page-disclaimer"></div>
  <div id="site-footer"></div>
  <script src="${root}js/agents.js?v=${ASSET_V.agents}"></script>
  <script src="${root}js/site.js?v=${ASSET_V.siteJs}"></script>
  <script src="${root}js/idx-config.js?v=${ASSET_V.idxConfig}"></script>
  <script src="${root}js/idx-core.js?v=${ASSET_V.idxCore}"></script>
  <script src="${root}js/idx-lead.js?v=${ASSET_V.idxLead}"></script>
  <script src="${root}js/idx-agent.js?v=${ASSET_V.idxAgent}"></script>
</body>
</html>
`;
}

function writeAgentPages(agent) {
  const clean = pageHref(agent);
  if (!clean) return;
  const cleanDir = path.join(ROOT, clean);
  const slugDir = path.join(ROOT, "agents", agent.slug);
  fs.mkdirSync(cleanDir, { recursive: true });
  fs.mkdirSync(slugDir, { recursive: true });
  fs.writeFileSync(path.join(cleanDir, "index.html"), agentPageHtml(agent, 1));
  fs.writeFileSync(path.join(slugDir, "index.html"), agentPageHtml(agent, 2));
}

function writeSeo(agents) {
  const urls = PUBLIC_PAGES.map((page) => page);
  agents.forEach((agent) => {
    urls.push({ loc: "/" + pageHref(agent) + "/", changefreq: "weekly", priority: "0.8" });
    urls.push({ loc: "/agents/" + agent.slug + "/", changefreq: "weekly", priority: "0.6" });
  });
  const body = urls.map((page) => (
    "  <url>\n" +
    "    <loc>" + SITE + page.loc + "</loc>\n" +
    "    <changefreq>" + page.changefreq + "</changefreq>\n" +
    "    <priority>" + page.priority + "</priority>\n" +
    "  </url>"
  )).join("\n");
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"),
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    body + "\n</urlset>\n");
  fs.writeFileSync(path.join(ROOT, "robots.txt"),
    "User-agent: *\nAllow: /\nSitemap: " + SITE + "/sitemap.xml\n");
}

function updateNoscriptRoster(agents) {
  const file = path.join(ROOT, "agents/index.html");
  if (!fs.existsSync(file)) return;
  let html = fs.readFileSync(file, "utf8");
  const links = agents.map((agent) =>
    '<p class="agent-contact"><a href="../' + pageHref(agent) + '/">' + esc(agent.name) + "</a></p>"
  ).join("\n          ");
  html = html.replace(
    /<noscript>\s*<p class="agent-contact">[\s\S]*?<\/noscript>/,
    "<noscript>\n          " + links + "\n        </noscript>"
  );
  fs.writeFileSync(file, html);
}

/* Every new agent gets a branded link preview card from their own photo.
   Cards in assets/link-previews were made by hand and always win.
   Automatic ones live in assets/agents/link-cards, which the sync workflow already commits.
   An automatic card is rebuilt when the agent's photo, name or title changes. */
function ensureLinkCard(agent) {
  const slug = String(agent.slug || "").toLowerCase();
  if (!/^[a-z0-9-]+$/.test(slug) || !agent.img || /^https?:/i.test(agent.img)) return;
  const photo = path.join(ROOT, agent.img);
  if (!fs.existsSync(photo)) return;
  const recordPath = path.join(AUTO_CARD_DIR, "record.json");
  const record = readJson(recordPath, {});
  if (fs.existsSync(path.join(ROOT, "assets/link-previews/link-agent-" + slug + "-2026.jpg"))) return;
  const card = path.join(AUTO_CARD_DIR, "link-agent-" + slug + "-2026.jpg");
  const role = displayRole(agent);
  const key = crypto.createHash("sha256").update(fs.readFileSync(photo)).update("|" + agent.name + "|" + role).digest("hex");
  if (fs.existsSync(card) && record[slug] === key) return;
  fs.mkdirSync(AUTO_CARD_DIR, { recursive: true });
  if (spawnSync("python3", ["-c", "import numpy"]).status !== 0) {
    spawnSync("python3", ["-m", "pip", "install", "--quiet", "numpy"], { encoding: "utf8" });
  }
  const run = spawnSync("python3", [path.join(ROOT, "scripts/link_card.py"), photo, agent.name, role, card], { encoding: "utf8" });
  if (run.status !== 0) {
    console.warn("link card skipped for", slug, run.stderr || run.stdout);
    return;
  }
  record[slug] = key;
  writeJson(recordPath, record);
}

async function main() {
  const cfg = readJson(FEED_CFG, {});
  const feedUrl = String(cfg.feedUrl || "").trim();
  const previous = readJson(ROSTER_PATH, { agents: [] });
  const prevBySlug = {};
  (previous.agents || []).forEach((agent) => { prevBySlug[agent.slug] = agent; });

  let remote = [];
  if (feedUrl) {
    const data = await fetchFeed(feedUrl);
    remote = asList(data).filter((agent) => agent && !isHidden(agent));
  }
  if (!remote.length) {
    console.warn("Live feed returned no public agents; keeping the existing roster.json.");
    remote = previous.agents || [];
  }

  const agents = [];
  for (const raw of remote) {
    const merged = mergeAgent(raw, prevBySlug[String(raw.slug || "").toLowerCase()]);
    if (!merged) continue;
    if (!merged.img || /^https?:\/\//i.test(merged.img)) {
      const downloaded = await downloadPhoto(raw.photoUrl || raw.img || "", merged.slug);
      if (downloaded) merged.img = downloaded;
    }
    const local = preferLocalPhoto(merged);
    if (local) merged.img = local;
    const disk = merged.img && !/^https?:\/\//i.test(merged.img) ? path.join(ROOT, merged.img) : "";
    if (disk) optimizePhoto(disk.replace(/\.webp$/i, path.extname(disk) === ".webp" ? ".png" : path.extname(disk)));
    if (disk && disk.endsWith(".webp")) {
      const png = disk.replace(/\.webp$/i, ".png");
      const jpg = disk.replace(/\.webp$/i, ".jpg");
      if (fs.existsSync(png)) optimizePhoto(png);
      else if (fs.existsSync(jpg)) optimizePhoto(jpg);
      else optimizePhoto(disk);
    }
    agents.push(merged);
  }

  agents.sort((a, b) => {
    if (a.slug === "enrique-esparza") return -1;
    if (b.slug === "enrique-esparza") return 1;
    return a.name.localeCompare(b.name);
  });

  writeJson(ROSTER_PATH, { agents });
  const staticSlugs = agents.map((agent) => agent.slug);
  writeJson(FEED_CFG, {
    _comment: cfg._comment || "feedUrl is the shared public roster. staticSlugs lists generated profile folders.",
    feedUrl: feedUrl,
    staticSlugs
  });
  agents.forEach(ensureLinkCard);
  agents.forEach(writeAgentPages);
  writeSeo(agents);
  updateNoscriptRoster(agents);
  console.log("Synced", agents.length, "agents:", agents.map((a) => a.slug).join(", "));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
