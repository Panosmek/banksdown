import { Map as MapLibreMap, Marker, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import { BRAND } from "./brand.js";
import { greekCartelHtml } from "./greek.js";

setWorkerUrl(workerUrl);

const TYPE_COLORS = {
  "Bank failure": "#e7b2a4",
  "Withdrawal limits": "#e0b15a",
  Debanking: "#c9b6e4",
  Outage: "#9ec0e6",
  "Cash shortage": "#8fcdb8",
  "Branch closures": "#b7b1a6",
  "Frozen funds": "#8eb7d4",
  "Capital controls": "#d2c08a",
  "Cyber attack": "#f0d7a8",
  "Data breach": "#e3c48a",
  "Payment disruption": "#d7a27a",
  "Service disruption": "#cfc3ae"
};

const COUNTRY_COORDS = {
  Nigeria: [9.082, 8.6753],
  "United States": [39.8283, -98.5795],
  Switzerland: [46.8182, 8.2275],
  Sudan: [12.8628, 30.2176],
  "United Kingdom": [54.7024, -3.2766],
  India: [20.5937, 78.9629],
  Haiti: [18.9712, -72.2852],
  Lebanon: [33.8547, 35.8623],
  Syria: [34.8021, 38.9968],
  Argentina: [-38.4161, -63.6167],
  Bolivia: [-16.2902, -63.5887],
  Iran: [32.4279, 53.688],
  "Palestinian territories (Gaza)": [31.3547, 34.3088],
  Brazil: [-14.235, -51.9253],
  Bangladesh: [23.685, 90.3563],
  Myanmar: [21.9162, 95.956],
  Cambodia: [12.5657, 104.991],
  Uganda: [1.3733, 32.2903],
  "North Macedonia": [41.6086, 21.7453],
  Paraguay: [-23.4425, -58.4438],
  Singapore: [1.3521, 103.8198],
  Malaysia: [4.2105, 101.9758],
  Greece: [39.0742, 21.8243],
  Australia: [-25.2744, 133.7751],
  France: [46.2276, 2.2137],
  Croatia: [45.1, 15.2],
  Luxembourg: [49.8153, 6.1296],
  Portugal: [39.3999, -8.2245],
  "South Korea": [35.9078, 127.7669],
  Cyprus: [35.1264, 33.4299],
  Ghana: [7.9465, -1.0232],
  Italy: [41.8719, 12.5674]
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const OFFICIAL = /FDIC|Reserve Bank|central bank|Central Bank|Swiss National|UN OCHA|White House|OCC|Office of the Comptroller|Parliament|Maybank|Snappi/i;
const KEY_COUNTRIES = ["United States of America", "United States", "Canada", "Brazil", "Russia", "China", "India", "Australia", "Argentina", "South Africa"];
const INCIDENT_CUTOFF = "2026-01-01";
const RANGE_START = "2026-01";
const RANGE_END = "2026-12";
const CITY_COORDS = {
  Chicago: [41.8781, -87.6298],
  LaGrange: [33.0393, -85.0313],
  Indiana: [39.8494, -86.2583],
  Lenexa: [38.9536, -94.7336],
  Philadelphia: [39.9526, -75.1652],
  Irvine: [33.6846, -117.8265],
  Evansville: [37.9716, -87.5711],
  Bitola: [41.0297, 21.3294],
  Ioannina: [39.665, 20.8537],
  Maroussi: [38.05, 23.8]
};
const STYLE_URL = "https://tiles.openfreemap.org/styles/dark";
const WATCH_KEY = "bam-watch";
const NAME_NATIVE = ["coalesce", ["get", "name"], ""];
const NAME_LATIN = ["coalesce", ["get", "name:latin"], ""];
const NAME_NONLATIN = ["coalesce", ["get", "name:nonlatin"], ""];
const NON_LATIN_TAGS = ["name:el", "name:ru", "name:uk", "name:be", "name:mk", "name:zh", "name:zh-Hans", "name:zh-Hant", "name:ja", "name:ko", "name:ar", "name:he", "name:fa", "name:hi", "name:bn", "name:th", "name:ka", "name:hy", "name:am", "name:ur"];

function latinCandidate(field) {
  const candidate = ["coalesce", ["get", field], ""];
  const checks = [
    ["!=", candidate, ""],
    ["!=", candidate, NAME_NONLATIN],
    ["!", ["all", ["==", candidate, NAME_NATIVE], ["!=", NAME_LATIN, ""], ["!=", NAME_LATIN, NAME_NATIVE]]],
    ["!", ["all", ["==", candidate, NAME_NATIVE], ["!=", NAME_NONLATIN, ""], ["==", NAME_NATIVE, NAME_NONLATIN]]]
  ];
  NON_LATIN_TAGS.forEach((tag) => checks.push(["!=", candidate, ["coalesce", ["get", tag], ""]]));
  return ["all", ...checks];
}

const ENGLISH_FIELD = [
  "case",
  latinCandidate("name:en"), ["get", "name:en"],
  latinCandidate("name_en"), ["get", "name_en"],
  latinCandidate("name:latin"), ["get", "name:latin"],
  latinCandidate("name_int"), ["get", "name_int"],
  ["all", ["!=", NAME_NATIVE, ""], ["==", NAME_NONLATIN, ""], ["!", ["all", ["!=", NAME_LATIN, ""], ["!=", NAME_LATIN, NAME_NATIVE]]]], NAME_NATIVE,
  ""
];
const REDUCE_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const memoryStore = new Map();

const state = {
  events: [],
  query: "",
  showLive: true,
  showEarlier: true,
  hiddenTypes: new Set(),
  country: "",
  from: RANGE_START,
  to: RANGE_END,
  selectedId: "",
  projection: "globe",
  basemap: "map",
  panelCollapsed: false,
  filtersOpen: false,
  typeMenuOpen: false,
  idle: !REDUCE_MOTION,
  map: null,
  markers: [],
  hoverId: "",
  cardPinned: false,
  detailsId: "",
  styleReady: false,
  clusterKey: "",
  userMoved: false,
  hideTimer: 0
};

const $ = (sel, root = document) => root.querySelector(sel);

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function safeUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "";
  } catch {
    return "";
  }
}

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return memoryStore.has(key) ? memoryStore.get(key) : fallback;
  }
}

function writeStore(key, value) {
  memoryStore.set(key, value);
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* sandboxed previews may block storage */ }
}

function toast(message) {
  const el = $("#toast");
  el.hidden = false;
  el.textContent = message;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.hidden = true; }, 2200);
}

function sortKey(event) { return event.date_precision === "month" ? event.date + "-01" : event.date; }
function monthKey(event) { return event.date.slice(0, 7); }

function formatDate(event) {
  const [year, month, day] = event.date.split("-");
  const monthName = MONTHS[Number(month) - 1] || month;
  if (event.date_precision === "month" || !day) return monthName + " " + year;
  return Number(day) + " " + monthName + " " + year;
}

function monthLabel(key) {
  const [year, month] = key.split("-");
  return MONTHS_SHORT[Number(month) - 1] + " " + year;
}

function monthIndex(key) {
  const [year, month] = key.split("-").map(Number);
  return (year - 2026) * 12 + (month - 1);
}

function monthFromIndex(index) {
  const year = 2026 + Math.floor(index / 12);
  const month = (index % 12) + 1;
  return year + "-" + String(month).padStart(2, "0");
}

function inScope(event) {
  return String(event.date || "") >= INCIDENT_CUTOFF;
}

function cityFromEvent(event) {
  const text = [event.institution, event.summary].join(" ");
  return Object.keys(CITY_COORDS).find((city) => text.includes(city)) || "";
}

function isLive(event) { return event.live === true || event.status === "live"; }
function isResolved(event) { return event.status === "resolved"; }
function typeColor(type) { return TYPE_COLORS[type] || "#d4b483"; }
function sourceType(name) { return OFFICIAL.test(name || "") ? "Official" : "News"; }

function sourcesOf(event) {
  const list = Array.isArray(event.sources) && event.sources.length
    ? event.sources
    : [{ type: sourceType(event.source_name), name: event.source_name, url: event.source_url }];
  const seen = new Set();
  return list.filter((source) => {
    const key = (source.url || source.name || "").trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function hashId(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return hash;
}

function placeEvent(event, index, total) {
  const city = cityFromEvent(event);
  if (city) return { lat: CITY_COORDS[city][0], lng: CITY_COORDS[city][1] };
  const coords = COUNTRY_COORDS[event.country];
  if (!coords) return null;
  if (total <= 1) return { lat: coords[0], lng: coords[1] };
  const angle = ((hashId(event.id) % 360) + index * (360 / total)) * Math.PI / 180;
  const radius = 0.55 + (index % 4) * 0.28;
  return { lat: coords[0] + Math.sin(angle) * radius, lng: coords[1] + Math.cos(angle) * radius * 1.15 };
}

function withPositions(list) {
  const groups = new Map();
  list.forEach((event) => {
    if (!groups.has(event.country)) groups.set(event.country, []);
    groups.get(event.country).push(event);
  });
  const placed = [];
  groups.forEach((events) => {
    events.forEach((event, index) => {
      const point = placeEvent(event, index, events.length);
      if (point) placed.push({ event, ...point });
    });
  });
  return placed;
}

function allTypes() {
  return [...new Set(state.events.map((event) => event.event_type))].sort((a, b) => a.localeCompare(b));
}

function activeFilterCount() {
  let count = 0;
  if (!state.showLive || !state.showEarlier) count += 1;
  if (state.hiddenTypes.size) count += 1;
  if (state.from !== RANGE_START || state.to !== RANGE_END) count += 1;
  if (state.country) count += 1;
  return count;
}

function filteredEvents() {
  const q = state.query.trim().toLowerCase();
  return state.events.filter((event) => {
    const month = monthKey(event);
    const hay = [event.institution, event.country, event.event_type, event.summary].join(" ").toLowerCase();
    const live = isLive(event);
    return (live ? state.showLive : state.showEarlier) &&
      !state.hiddenTypes.has(event.event_type) &&
      (!state.country || event.country === state.country) &&
      (!q || hay.includes(q)) &&
      month >= state.from && month <= state.to;
  }).sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
}

function statusPill(event, detailed) {
  if (isLive(event)) return '<span class="live-pill">' + (detailed ? "Live as of 27 Dec 2026" : "Live") + "</span>";
  if (isResolved(event)) return '<span class="resolved-pill">Resolved</span>';
  return "";
}

function typePill(type) {
  return '<span class="type-pill"><i style="background:' + typeColor(type) + '"></i>' + esc(type) + "</span>";
}

function cleanPath(path) {
  const trimmed = (path || "/").split("?")[0].replace(/\/+$/, "") || "/";
  return trimmed === "/about" ? "/" : trimmed;
}

function normalizeLocation() {
  const hash = location.hash || "";
  if (hash.startsWith("#/")) {
    history.replaceState(null, "", cleanPath(hash.slice(1)));
    return;
  }
  const pathName = location.pathname.replace(/\/+$/, "") || "/";
  if (pathName === "/about" || (location.pathname !== pathName && pathName !== "/")) {
    history.replaceState(null, "", pathName === "/about" ? "/" : pathName);
  }
}

function currentPath() {
  normalizeLocation();
  return cleanPath(location.pathname);
}

function navigate(path, replace) {
  const next = cleanPath(path);
  const here = cleanPath(location.pathname);
  if (here === next && !location.hash) {
    route();
    return;
  }
  history[replace ? "replaceState" : "pushState"](null, "", next);
  route();
}

function setNav(name) {
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === name) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

const HOME_SEO = {
  title: "BanksDown — Live Global Bank Outage & Cyberattack Tracker",
  description: "Track live banking outages, cyberattacks, card declines, and digital banking disruptions across major banks worldwide. Interactive 3D globe map and incident log updated hourly.",
  url: "https://banksdown.com/"
};

const GREEK_SEO = {
  title: "Greek Banking Cartel, 2026 Fee Rulings & Bank Outages — BanksDown",
  description: "2026 Greek court rulings on illegal monthly bank account fees, the 2023 Hellenic Competition Commission cartel decision, Greek banking outages, and alternatives.",
  url: "https://banksdown.com/greekcartel"
};

function setMeta(selector, value) {
  const node = document.querySelector(selector);
  if (node) node.setAttribute("content", value);
}

function applySeo(path) {
  const seo = path === "/greekcartel" ? GREEK_SEO : HOME_SEO;
  document.title = seo.title;
  setMeta('meta[name="description"]', seo.description);
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.setAttribute("href", seo.url);
  setMeta('meta[property="og:title"]', seo.title);
  setMeta('meta[property="og:description"]', seo.description);
  setMeta('meta[property="og:url"]', seo.url);
  setMeta('meta[name="twitter:title"]', seo.title);
  setMeta('meta[name="twitter:description"]', seo.description);
}

function applyBrand(page) {
  document.title = page ? page + " · " + BRAND.name : HOME_SEO.title;
}

function updateSignal(list) {
  const live = list.filter(isLive).length;
  $("#signalReadout").innerHTML = live
    ? "<b>" + live + " live as of 27 Dec 2026</b> · " + list.length + " shown"
    : list.length + " shown";
  $("#statusLive").textContent = live + " live · " + list.length + " shown";
}

function typeMenuLabel() {
  const types = allTypes();
  const selected = types.filter((type) => !state.hiddenTypes.has(type));
  if (!selected.length) return "No categories";
  if (selected.length === types.length) return "All categories";
  if (selected.length === 1) return selected[0];
  return selected.length + " categories";
}

function typeMenuHtml() {
  return allTypes().map((type) => {
    const on = !state.hiddenTypes.has(type);
    return '<button class="multi-option' + (on ? " is-on" : "") + '" type="button" role="option" aria-selected="' + on + '" data-type="' + esc(type) + '">' +
      '<span class="check">' + (on ? "✓" : "") + "</span>" +
      '<i style="background:' + typeColor(type) + '"></i>' + esc(type) + "</button>";
  }).join("");
}

function syncFilterPanel(panel) {
  if (!panel) return;
  panel.hidden = !state.filtersOpen;
  panel.querySelectorAll("[data-status]").forEach((btn) => {
    const on = btn.dataset.status === "live" ? state.showLive : state.showEarlier;
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });
  const label = panel.querySelector("[data-type-label]");
  if (label) label.textContent = typeMenuLabel();
  const menu = panel.querySelector("[data-type-menu]");
  if (menu) {
    menu.innerHTML = typeMenuHtml();
    menu.hidden = !state.typeMenuOpen;
  }
  const typeBtn = panel.querySelector("[data-type-btn]");
  if (typeBtn) typeBtn.setAttribute("aria-expanded", state.typeMenuOpen ? "true" : "false");
  const max = monthIndex(RANGE_END);
  const from = monthIndex(state.from);
  const to = monthIndex(state.to);
  const left = (from / max) * 100;
  const right = (to / max) * 100;
  const fill = panel.querySelector("[data-range-fill]");
  const thumbFrom = panel.querySelector('[data-thumb="from"]');
  const thumbTo = panel.querySelector('[data-thumb="to"]');
  const rangeLabel = panel.querySelector("[data-range-label]");
  if (fill) {
    fill.style.left = left + "%";
    fill.style.width = Math.max(0, right - left) + "%";
  }
  if (thumbFrom) thumbFrom.style.left = left + "%";
  if (thumbTo) thumbTo.style.left = right + "%";
  if (rangeLabel) rangeLabel.textContent = monthLabel(state.from) + " – " + monthLabel(state.to);
  const note = panel.querySelector("[data-country-note]");
  if (note) {
    note.hidden = !state.country;
    note.textContent = state.country ? "Country: " + state.country : "";
  }
}

function syncFilterUi() {
  const count = activeFilterCount();
  $("#filterCount").hidden = count === 0;
  $("#filterCount").textContent = String(count);
  $("#filterToggle").classList.toggle("is-on", count > 0 || state.filtersOpen);
  $("#filterToggle").setAttribute("aria-expanded", state.filtersOpen ? "true" : "false");
  syncFilterPanel($("#filterPanel"));
  const pageToggle = $("#pageFilterToggle");
  if (pageToggle) {
    pageToggle.classList.toggle("is-on", count > 0 || state.filtersOpen);
    pageToggle.setAttribute("aria-expanded", state.filtersOpen ? "true" : "false");
    const pageCount = pageToggle.querySelector(".filter-count");
    if (pageCount) {
      pageCount.hidden = count === 0;
      pageCount.textContent = String(count);
    } else if (count) {
      pageToggle.insertAdjacentHTML("beforeend", '<span class="filter-count">' + count + "</span>");
    }
  }
  syncFilterPanel($("#pageView [data-filter-panel]"));
  if ($("#searchInput") && document.activeElement !== $("#searchInput")) $("#searchInput").value = state.query;
  const pageSearch = $("#pageSearch");
  if (pageSearch && document.activeElement !== pageSearch) pageSearch.value = state.query;
}

function renderFeed(list) {
  $("#feedCount").textContent = list.length + (list.length === 1 ? " incident" : " incidents");
  if (!list.length) {
    $("#feed").innerHTML = '<p class="empty">No incidents match these filters.</p>';
    return;
  }
  let lastDate = "";
  $("#feed").innerHTML = list.map((event) => {
    const label = formatDate(event);
    const heading = label === lastDate ? "" : '<h2 class="feed-date">' + esc(label) + "</h2>";
    lastDate = label;
    return heading +
      '<button class="feed-item' + (state.selectedId === event.id ? " on" : "") + '" type="button" data-id="' + esc(event.id) + '">' +
        '<div class="meta"><span>' + esc(event.country) + "</span>" + statusPill(event) + "</div>" +
        "<strong>" + esc(event.institution) + "</strong>" +
        typePill(event.event_type) +
      "</button>";
  }).join("");
}

function incidentCard(event) {
  return '<button class="incident-card" type="button" data-id="' + esc(event.id) + '">' +
    '<div class="meta"><span>' + esc(formatDate(event)) + " · " + esc(event.country) + "</span>" + statusPill(event) + "</div>" +
    "<strong>" + esc(event.institution) + "</strong>" +
    typePill(event.event_type) +
    '<span class="summary">' + esc(event.summary) + "</span>" +
  "</button>";
}

function pageFilterPanelHtml() {
  return '<div class="filter-panel" data-filter-panel' + (state.filtersOpen ? "" : " hidden") + ">" +
    '<div class="filter-head"><span>Filters</span><button class="text-btn" type="button" data-reset-filters>Reset</button></div>' +
    '<div class="layer-block"><div class="layer-label">Status</div><div class="chip-row" data-status-layers>' +
      '<button class="chip' + (state.showLive ? " is-on" : "") + '" type="button" data-status="live" aria-pressed="' + state.showLive + '">Live</button>' +
      '<button class="chip' + (state.showEarlier ? " is-on" : "") + '" type="button" data-status="earlier" aria-pressed="' + state.showEarlier + '">Earlier</button>' +
    "</div></div>" +
    '<div class="layer-block"><div class="layer-label">Categories</div><div class="multi">' +
      '<button class="multi-btn" type="button" data-type-btn aria-expanded="' + state.typeMenuOpen + '" aria-haspopup="listbox">' +
        '<span data-type-label>' + esc(typeMenuLabel()) + "</span>" +
        '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="m7 10 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      "</button>" +
      '<div class="multi-menu" data-type-menu' + (state.typeMenuOpen ? "" : " hidden") + ' role="listbox" aria-multiselectable="true">' + typeMenuHtml() + "</div>" +
    "</div></div>" +
    '<div class="layer-block"><div class="range-head"><span class="layer-label" data-range-label>' + esc(monthLabel(state.from) + " – " + monthLabel(state.to)) + "</span></div>" +
      '<div class="range" data-range><div class="range-fill" data-range-fill></div>' +
      '<button class="range-thumb" type="button" data-thumb="from" aria-label="Start month"></button>' +
      '<button class="range-thumb" type="button" data-thumb="to" aria-label="End month"></button></div></div>' +
    '<p class="filter-note" data-country-note' + (state.country ? "" : " hidden") + ">" + (state.country ? "Country: " + esc(state.country) : "") + "</p>" +
  "</div>";
}

function pageFilterBar() {
  const count = activeFilterCount();
  return '<div class="page-tools">' +
    '<label class="search"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="6.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m16 16 4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' +
    '<input id="pageSearch" type="search" placeholder="Search banks or countries" autocomplete="off" value="' + esc(state.query) + '" /></label>' +
    '<button class="filter-btn' + (count || state.filtersOpen ? " is-on" : "") + '" type="button" id="pageFilterToggle" aria-expanded="' + state.filtersOpen + '">Filters' +
    (count ? '<span class="filter-count">' + count + "</span>" : "") + "</button>" +
    (state.filtersOpen ? pageFilterPanelHtml() : "") +
  "</div>";
}

function refreshDataViews() {
  const list = filteredEvents();
  updateSignal(list);
  syncFilterUi();
  const path = currentPath();
  if (path === "/list") renderList(list);
  else if (path === "/insights") renderInsights(list);
  else if (path === "/" || path.startsWith("/event/")) {
    renderFeed(list);
    state.clusterKey = "";
    drawMarkers(list);
  }
}

function clusterPoints(points) {
  if (!state.map) return [];
  const radius = state.map.getZoom() <= 2.2 ? 46 : 30;
  const projected = points.map((point) => {
    const xy = state.map.project([point.lng, point.lat]);
    return { ...point, x: xy.x, y: xy.y };
  });
  const used = new Set();
  const clusters = [];
  projected.sort((a, b) => Number(isLive(b.event)) - Number(isLive(a.event)));
  projected.forEach((point, index) => {
    if (used.has(index)) return;
    const members = [point];
    used.add(index);
    projected.forEach((other, otherIndex) => {
      if (used.has(otherIndex)) return;
      if (Math.hypot(other.x - point.x, other.y - point.y) <= radius) {
        members.push(other);
        used.add(otherIndex);
      }
    });
    clusters.push(members);
  });
  return clusters;
}

function clearMarkers() {
  state.markers.forEach((marker) => marker.remove());
  state.markers = [];
  state.clusterKey = "";
}

function clusterSignature(clusters) {
  return clusters.map((members) => members.map((item) => item.event.id).sort().join(",")).sort().join("|");
}

function markerElement(members) {
  const live = members.some((item) => isLive(item.event));
  const cluster = members.length > 1;
  const el = document.createElement("button");
  el.type = "button";
  el.className = "bam-marker";
  el.setAttribute("aria-label", cluster ? members.length + " incidents" : members[0].event.institution);
  const pin = document.createElement("span");
  const selected = !cluster && members[0].event.id === state.selectedId && state.detailsId === members[0].event.id;
  pin.className = "pin " + (cluster ? "cluster" : live ? "live" : "earlier") + (cluster && live ? " has-live" : "") + (selected ? " selected" : "");
  if (cluster) pin.textContent = String(members.length);
  el.appendChild(pin);
  return el;
}

function drawMarkers(list) {
  if (!state.map || !state.styleReady) return;
  const clusters = clusterPoints(withPositions(list || filteredEvents()));
  const key = clusterSignature(clusters);
  if (key === state.clusterKey && state.markers.length) return;
  clearMarkers();
  state.clusterKey = key;
  clusters.forEach((members) => {
    const lat = members.reduce((sum, item) => sum + item.lat, 0) / members.length;
    const lng = members.reduce((sum, item) => sum + item.lng, 0) / members.length;
    const el = markerElement(members);
    const marker = new Marker({ element: el, opacityWhenCovered: "0", anchor: "center" }).setLngLat([lng, lat]).addTo(state.map);
    if (members.length === 1) {
      el.addEventListener("mouseenter", () => {
        if (state.cardPinned) return;
        clearTimeout(state.hideTimer);
        showCard(members[0].event, false);
      });
      el.addEventListener("mouseleave", () => scheduleHideCard());
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        openIncident(members[0].event.id);
      });
    } else {
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        hideCard();
        flyToCluster(members);
      });
    }
    state.markers.push(marker);
  });
}

function flyToCluster(members) {
  stopIdle();
  state.userMoved = true;
  const lngs = members.map((item) => item.lng);
  const lats = members.map((item) => item.lat);
  const west = Math.min(...lngs);
  const east = Math.max(...lngs);
  const south = Math.min(...lats);
  const north = Math.max(...lats);
  if (east - west < 0.4 && north - south < 0.4) {
    state.map.easeTo({
      center: [(west + east) / 2, (south + north) / 2],
      zoom: Math.min(6.2, state.map.getZoom() + 2.2),
      duration: REDUCE_MOTION ? 0 : 700,
      padding: mapPadding()
    });
    return;
  }
  state.map.fitBounds([[west, south], [east, north]], {
    padding: mapPadding(70),
    maxZoom: 5.8,
    duration: REDUCE_MOTION ? 0 : 800
  });
}

function openIncident(id) {
  const event = state.events.find((item) => item.id === id);
  if (!event) return;
  const next = "/event/" + encodeURIComponent(id);
  if (currentPath() === next) {
    setNav("map");
    showMapShell();
    openDetails(id);
    return;
  }
  navigate(next);
}

function flyToEvent(event) {
  const placed = withPositions(state.events).find((item) => item.event.id === event.id);
  if (!placed || !state.map) return;
  stopIdle();
  state.userMoved = true;
  state.selectedId = event.id;
  state.map.easeTo({
    center: [placed.lng, placed.lat],
    zoom: Math.max(6.5, Math.min(7.4, state.map.getZoom() < 6.5 ? 6.5 : state.map.getZoom())),
    duration: REDUCE_MOTION ? 0 : 800,
    padding: mapPadding()
  });
}

function mapPadding(extra = 0) {
  const mobile = window.innerWidth <= 860;
  const panelOpen = !state.panelCollapsed;
  const detailsOpen = Boolean(state.detailsId);
  if (mobile) {
    return {
      top: 16 + extra,
      right: 14 + extra,
      bottom: (detailsOpen ? Math.min(window.innerHeight * 0.62, 520) : panelOpen ? Math.min(window.innerHeight * 0.62, 520) : 86) + extra,
      left: 14 + extra
    };
  }
  return {
    top: 36 + extra,
    right: (detailsOpen ? 396 : 28) + extra,
    bottom: 148 + extra,
    left: (panelOpen ? 372 : 28) + extra
  };
}

function syncMapChrome() {
  const controls = $("#mapControls");
  if (!controls) return;
  if (window.innerWidth <= 860) {
    controls.style.left = "";
    controls.style.transform = "";
    return;
  }
  const pad = mapPadding();
  const center = pad.left + (window.innerWidth - pad.left - pad.right) / 2;
  controls.style.left = Math.round(center) + "px";
  controls.style.transform = "translateX(-50%)";
}

function heroZoom() {
  const pad = mapPadding();
  const mobile = window.innerWidth <= 860;
  const top = mobile ? 96 : 52;
  const width = Math.max(200, window.innerWidth - pad.left - pad.right);
  const status = mobile ? 52 : 40;
  const height = Math.max(mobile ? 140 : 240, window.innerHeight - top - status - pad.top - pad.bottom);
  if (mobile) {
    const target = Math.min(width * 0.82, height * 0.8);
    return Math.max(0.68, Math.min(1.12, Math.log2(target / 108)));
  }
  const target = Math.min(width, height) * (window.innerWidth < 1200 ? 0.72 : 0.8);
  const boost = state.panelCollapsed ? 0.06 : 0;
  return Math.max(1.28, Math.min(2.7, Math.log2(target / 108) + boost));
}

function frameHero(animate) {
  if (!state.map) return;
  const duration = animate && !REDUCE_MOTION ? 520 : 0;
  const padding = mapPadding();
  state.map.resize();
  state.map.setPadding(padding);
  syncMapChrome();
  if (state.projection === "globe") {
    state.map.easeTo({
      center: state.userMoved ? state.map.getCenter() : [12, 18],
      zoom: state.userMoved ? state.map.getZoom() : heroZoom(),
      padding,
      duration
    });
    return;
  }
  if (!state.userMoved) {
    state.map.fitBounds([[-170, -56], [190, 76]], {
      padding: {
        top: padding.top + 8,
        right: padding.right + 28,
        bottom: padding.bottom + 8,
        left: padding.left + 18
      },
      duration,
      maxZoom: 1.2
    });
  } else {
    state.map.easeTo({ padding, duration });
  }
}

function markerPoint(event) {
  const placed = withPositions(state.events).find((item) => item.event.id === event.id);
  if (!placed || !state.map) return null;
  const point = state.map.project([placed.lng, placed.lat]);
  const rect = $("#map").getBoundingClientRect();
  return { x: rect.left + point.x, y: rect.top + point.y };
}

function placeCard(card, point) {
  const bounds = $("#mapView").getBoundingClientRect();
  const width = card.offsetWidth || 248;
  const height = card.offsetHeight || 120;
  const pad = 12;
  let x = point.x + 16;
  let y = point.y - height / 2;
  if (x + width > bounds.right - pad) x = point.x - width - 16;
  if (x < bounds.left + pad) x = bounds.left + pad;
  if (y < bounds.top + pad) y = bounds.top + pad;
  if (y + height > bounds.bottom - pad) y = bounds.bottom - height - pad;
  card.style.left = Math.round(x - bounds.left) + "px";
  card.style.top = Math.round(y - bounds.top) + "px";
}

function showCard(event, pinned) {
  const point = markerPoint(event);
  if (!point) return;
  const card = $("#hoverCard");
  state.hoverId = event.id;
  state.cardPinned = Boolean(pinned);
  card.hidden = false;
  card.innerHTML =
    '<div class="meta"><span>' + esc(event.country) + "</span>" + statusPill(event) + "</div>" +
    "<strong>" + esc(event.institution) + "</strong>" +
    '<div class="meta">' + esc(formatDate(event)) + "</div>" +
    typePill(event.event_type);
  placeCard(card, point);
}

function hideCard() {
  clearTimeout(state.hideTimer);
  state.hoverId = "";
  state.cardPinned = false;
  const card = $("#hoverCard");
  card.hidden = true;
  card.innerHTML = "";
}

function scheduleHideCard() {
  if (state.cardPinned) return;
  clearTimeout(state.hideTimer);
  state.hideTimer = window.setTimeout(() => hideCard(), 180);
}

function sourceKind(type) {
  if (!type) return "Source";
  if (type === "X") return "X post";
  return type;
}

function sourceList(event) {
  return '<div class="sources">' + sourcesOf(event).map((source) => {
    const href = safeUrl(source.url);
    const inner = '<span class="source-type">' + esc(sourceKind(source.type)) + '</span><span class="source-name">' + esc(source.name || "Source") + "</span>";
    return href
      ? '<a class="source-row" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + inner + "</a>"
      : '<div class="source-row">' + inner + "</div>";
  }).join("") + "</div>";
}

function watchState() {
  const stored = readStore(WATCH_KEY, { countries: [], institutions: [] });
  return {
    countries: Array.isArray(stored.countries) ? stored.countries : [],
    institutions: Array.isArray(stored.institutions) ? stored.institutions : []
  };
}

function isWatched(kind, value) { return watchState()[kind].includes(value); }

function toggleWatch(kind, value) {
  const watch = watchState();
  const list = watch[kind];
  const index = list.indexOf(value);
  if (index >= 0) list.splice(index, 1);
  else list.push(value);
  writeStore(WATCH_KEY, watch);
  toast(index >= 0 ? "Removed from this browser" : "Saved in this browser");
}

function similarText(a, b) {
  const words = (value) => new Set(String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter((word) => word.length > 3));
  const left = words(a);
  const right = words(b);
  if (!left.size || !right.size) return false;
  let hit = 0;
  right.forEach((word) => { if (left.has(word)) hit += 1; });
  return hit / right.size >= 0.68;
}

function openDetails(id) {
  const event = state.events.find((item) => item.id === id);
  const panel = $("#detailsPanel");
  if (!event) {
    panel.hidden = true;
    state.detailsId = "";
    return;
  }
  hideCard();
  state.detailsId = event.id;
  state.selectedId = event.id;
  panel.hidden = false;
  $("#mapView").classList.add("details-open");
  syncMapChrome();
  const liveNote = isLive(event) && event.live_basis && !similarText(event.summary, event.live_basis)
    ? "<p>" + esc(event.live_basis) + "</p>"
    : "";
  panel.innerHTML =
    '<div class="details-top"><div class="meta">' + (statusPill(event, true) || "") + "</div>" +
    '<button class="close" type="button" id="closeDetails" aria-label="Close details">×</button></div>' +
    "<h2>" + esc(event.institution) + "</h2>" +
    typePill(event.event_type) +
    '<dl class="facts">' +
      "<div><dt>Date</dt><dd>" + esc(formatDate(event)) + (event.date_precision === "month" ? " · month only" : "") + "</dd></div>" +
      "<div><dt>Country</dt><dd>" + esc(event.country) + "</dd></div>" +
      (event.people_or_accounts_affected ? '<div class="wide"><dt>Affected, as reported</dt><dd>' + esc(event.people_or_accounts_affected) + "</dd></div>" : "") +
    "</dl>" +
    '<div class="watch-row">' +
      '<button class="ghost' + (isWatched("institutions", event.institution) ? " is-on" : "") + '" type="button" id="watchBank">' + (isWatched("institutions", event.institution) ? "Watching bank" : "Watch bank") + "</button>" +
      '<button class="ghost' + (isWatched("countries", event.country) ? " is-on" : "") + '" type="button" id="watchCountry">' + (isWatched("countries", event.country) ? "Watching country" : "Watch country") + "</button>" +
    "</div>" +
    "<p>" + esc(event.summary) + "</p>" +
    liveNote +
    "<h3>Sources</h3>" + sourceList(event);
  $("#closeDetails").onclick = closeDetails;
  $("#watchBank").onclick = () => { toggleWatch("institutions", event.institution); openDetails(id); };
  $("#watchCountry").onclick = () => { toggleWatch("countries", event.country); openDetails(id); };
  flyToEvent(event);
  applyLabelDensity();
  state.clusterKey = "";
  drawMarkers(filteredEvents());
  renderFeed(filteredEvents());
}

function closeDetails() {
  state.detailsId = "";
  $("#detailsPanel").hidden = true;
  $("#detailsPanel").innerHTML = "";
  $("#mapView").classList.remove("details-open");
  syncMapChrome();
  applyLabelDensity();
  state.clusterKey = "";
  if (state.map && state.styleReady) drawMarkers(filteredEvents());
  if (state.map && !$("#mapView").hidden) {
    state.userMoved = false;
    frameHero(true);
  }
}

function pageToolsMatch() {
  return Boolean($("#pageSearch")) && Boolean($("#pageView [data-filter-panel]")) === state.filtersOpen;
}

function renderList(list) {
  const results = list.length ? list.map(incidentCard).join("") : '<p class="empty">No incidents match these filters.</p>';
  if (pageToolsMatch() && $("#listResults")) {
    $("#listLede").textContent = list.length + " incidents match the current filters.";
    $("#listResults").innerHTML = results;
    syncFilterUi();
    return;
  }
  $("#pageView").innerHTML =
    '<section class="page">' +
      '<p class="eyebrow">Incident list</p>' +
      "<h1>Every logged <em>incident</em></h1>" +
      '<p class="lede" id="listLede">' + list.length + " incidents match the current filters.</p>" +
      pageFilterBar() +
      '<div class="list-grid" id="listResults">' + results + "</div>" +
    "</section>";
  bindPageFilters();
}

function countBy(list, keyFn) {
  const map = new Map();
  list.forEach((item) => {
    const key = keyFn(item);
    map.set(key, (map.get(key) || 0) + 1);
  });
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function monthSeries(list) {
  const keys = [];
  for (let i = 0; i <= monthIndex(RANGE_END); i += 1) keys.push(monthFromIndex(i));
  const counts = Object.fromEntries(keys.map((key) => [key, 0]));
  list.forEach((event) => { counts[monthKey(event)] = (counts[monthKey(event)] || 0) + 1; });
  return keys.map((key) => [key, counts[key] || 0]);
}

function timelineChart(list) {
  const rows = monthSeries(list);
  const max = Math.max(1, ...rows.map((row) => row[1]));
  const width = 920;
  const height = 180;
  const left = 28;
  const right = 12;
  const top = 16;
  const bottom = 28;
  const innerW = width - left - right;
  const innerH = height - top - bottom;
  const points = rows.map((row, index) => {
    const x = left + (rows.length === 1 ? innerW / 2 : (index / (rows.length - 1)) * innerW);
    const y = top + innerH - (row[1] / max) * innerH;
    return [x, y, row];
  });
  const line = points.map((point, index) => (index ? "L" : "M") + point[0].toFixed(1) + " " + point[1].toFixed(1)).join(" ");
  const dots = points.filter((point) => point[2][1] > 0).map((point) =>
    '<circle cx="' + point[0].toFixed(1) + '" cy="' + point[1].toFixed(1) + '" r="3.2" fill="#e0c08a"></circle>'
  ).join("");
  const labels = points.map((point) =>
    '<text x="' + point[0].toFixed(1) + '" y="' + (height - 8) + '" text-anchor="middle">' + esc(MONTHS_SHORT[Number(point[2][0].slice(5)) - 1]) + "</text>"
  ).join("");
  return '<svg class="timeline" viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="Incidents by month">' +
    '<path d="' + line + '" fill="none" stroke="#e0c08a" stroke-width="1.6"></path>' + dots + labels + "</svg>";
}

function insightRows(rows, kind) {
  const max = Math.max(1, ...rows.map((row) => row[1]));
  return rows.map(([label, count]) =>
    '<button class="insight-hit" type="button" data-' + kind + '="' + esc(label) + '"><span>' + esc(label) + "</span><span>" + count + '</span><span class="bar-track"><span class="bar-fill" style="width:' + ((count / max) * 100) + '%"></span></span></button>'
  ).join("");
}

function insightsBody(list) {
  const live = list.filter(isLive).length;
  const countries = new Set(list.map((event) => event.country)).size;
  if (!list.length) return '<p class="empty">No incidents match these filters.</p>';
  return '<div class="insights-grid">' +
      '<div class="insight-card"><div class="metric">' + live + '</div><div class="metric-label">Live as of 27 Dec 2026</div></div>' +
      '<div class="insight-card"><div class="metric">' + countries + '</div><div class="metric-label">Countries in this view</div></div>' +
    "</div>" +
    '<div class="insight-card" style="margin-top:12px"><h2>Incidents over time</h2>' + timelineChart(list) + "</div>" +
    '<div class="insights-grid" style="margin-top:12px">' +
      '<div class="insight-card"><h2>By type</h2>' + insightRows(countBy(list, (event) => event.event_type), "type") + "</div>" +
      '<div class="insight-card"><h2>By country</h2>' + insightRows(countBy(list, (event) => event.country).slice(0, 8), "country") + "</div>" +
    "</div>";
}

function renderInsights(list) {
  if (pageToolsMatch() && $("#insightResults")) {
    $("#insightLede").textContent = list.length + " incidents in the current filters. Counts come only from logged incidents.";
    $("#insightResults").innerHTML = insightsBody(list);
    syncFilterUi();
    return;
  }
  $("#pageView").innerHTML =
    '<section class="page">' +
      '<p class="eyebrow">From the sourced dataset</p>' +
      "<h1>What the record <em>shows</em></h1>" +
      '<p class="lede" id="insightLede">' + list.length + " incidents in the current filters. Counts come only from logged incidents.</p>" +
      pageFilterBar() +
      '<div id="insightResults">' + insightsBody(list) + "</div>" +
    "</section>";
  bindPageFilters();
}

function applyStatusToggle(status) {
  if (status === "live") state.showLive = !state.showLive;
  else state.showEarlier = !state.showEarlier;
  if (!state.showLive && !state.showEarlier) {
    if (status === "live") state.showEarlier = true;
    else state.showLive = true;
  }
  refreshDataViews();
}

function applyTypeToggle(type) {
  if (state.hiddenTypes.has(type)) state.hiddenTypes.delete(type);
  else state.hiddenTypes.add(type);
  if (state.hiddenTypes.size === allTypes().length) state.hiddenTypes.delete(type);
  refreshDataViews();
}

function bindRange(panel) {
  if (!panel) return;
  const track = panel.querySelector("[data-range]");
  if (!track || track.dataset.bound === "1") return;
  track.dataset.bound = "1";
  const max = monthIndex(RANGE_END);
  const setFromPointer = (thumb, clientX) => {
    const rect = track.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const index = Math.round(ratio * max);
    if (thumb === "from") state.from = monthFromIndex(index);
    else state.to = monthFromIndex(index);
    if (state.from > state.to) {
      const swap = state.from;
      state.from = state.to;
      state.to = swap;
    }
    refreshDataViews();
  };
  panel.querySelectorAll("[data-thumb]").forEach((thumb) => {
    thumb.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      const move = (moveEv) => setFromPointer(thumb.dataset.thumb, moveEv.clientX);
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    });
  });
}

function bindFilterPanel(panel) {
  if (!panel || panel.dataset.bound === "1") return;
  panel.dataset.bound = "1";
  panel.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-reset-filters]")) {
      resetFilters();
      return;
    }
    const statusBtn = ev.target.closest("[data-status]");
    if (statusBtn) {
      applyStatusToggle(statusBtn.dataset.status);
      return;
    }
    const typeBtn = ev.target.closest("[data-type-btn]");
    if (typeBtn) {
      ev.stopPropagation();
      state.typeMenuOpen = !state.typeMenuOpen;
      syncFilterUi();
      return;
    }
    const option = ev.target.closest("[data-type]");
    if (option && option.closest("[data-type-menu]")) applyTypeToggle(option.dataset.type);
  });
  bindRange(panel);
}

function bindPageFilters() {
  const search = $("#pageSearch");
  if (search) {
    search.oninput = () => {
      state.query = search.value;
      refreshDataViews();
      const again = $("#pageSearch");
      if (again) {
        again.focus();
        const end = again.value.length;
        again.setSelectionRange(end, end);
      }
    };
  }
  const toggle = $("#pageFilterToggle");
  if (toggle) toggle.onclick = () => {
    state.filtersOpen = !state.filtersOpen;
    if (!state.filtersOpen) state.typeMenuOpen = false;
    refreshDataViews();
  };
  bindFilterPanel($("#pageView [data-filter-panel]"));
  syncFilterUi();
}

function showMapShell() {
  $("#mapView").hidden = false;
  $("#pageView").hidden = true;
  document.body.classList.remove("page-mode");
  applyBrand();
  if (state.map) {
    state.map.resize();
    frameHero(false);
    drawMarkers(filteredEvents());
  }
}

function showPage(html, nav, title) {
  closeDetails();
  hideCard();
  $("#mapView").hidden = true;
  $("#pageView").hidden = false;
  document.body.classList.add("page-mode");
  setNav(nav);
  applyBrand(title);
  $("#pageView").innerHTML = html;
}

function route() {
  const path = currentPath();
  applySeo(path);
  const pageView = $("#pageView");
  if (pageView) pageView.scrollTop = 0;
  const list = filteredEvents();
  updateSignal(list);
  if (path === "/list") {
    showPage("", "list", "List");
    renderList(list);
    return;
  }
  if (path === "/insights") {
    showPage("", "insights", "Insights");
    renderInsights(list);
    return;
  }
  if (path === "/greekcartel") {
    const cards = state.events.filter((event) => event.country === "Greece" && inScope(event)).sort((a, b) => sortKey(b).localeCompare(sortKey(a))).map(incidentCard).join("");
    showPage(greekCartelHtml(cards), "", "Greece");
    applySeo("/greekcartel");
    return;
  }
  if (path.startsWith("/event/")) {
    const id = decodeURIComponent(path.slice(7));
    const event = state.events.find((item) => item.id === id);
    if (!event) {
      navigate("/", true);
      return;
    }
    setNav("map");
    showMapShell();
    applyBrand(event.institution);
    openDetails(id);
    return;
  }
  setNav("map");
  closeDetails();
  hideCard();
  showMapShell();
  applySeo("/");
  renderFeed(list);
}

function forceEnglishLabels() {
  if (!state.map || !state.map.getStyle()) return;
  state.map.getStyle().layers.forEach((layer) => {
    if (layer.type !== "symbol") return;
    const field = layer.layout && layer.layout["text-field"];
    if (!field) return;
    if (Array.isArray(field) && field[0] === "to-string") return;
    try { state.map.setLayoutProperty(layer.id, "text-field", ENGLISH_FIELD); } catch { /* ignore non-text layers */ }
  });
}

function hideNoisyLayers() {
  if (!state.map) return;
  const zoom = state.map.getZoom();
  const satellite = state.basemap === "satellite";
  ["highway_name_motorway", "highway_name_other", "road_oneway", "road_oneway_opposite", "highway_path", "road_pier"].forEach((id) => {
    if (state.map.getLayer(id)) state.map.setLayoutProperty(id, "visibility", "none");
  });
  const hideRoads = Boolean(state.detailsId) || satellite || zoom < 7.4;
  state.map.getStyle().layers.forEach((layer) => {
    if (layer.type !== "line") return;
    if (!/^(highway|road|bridge|tunnel)/.test(layer.id)) return;
    if (layer.id === "highway_minor") {
      state.map.setLayoutProperty(layer.id, "visibility", !hideRoads && zoom >= 9.1 ? "visible" : "none");
      return;
    }
    state.map.setLayoutProperty(layer.id, "visibility", hideRoads ? "none" : "visible");
  });
}

function applyLabelDensity() {
  if (!state.map || !state.styleReady) return;
  const zoom = state.map.getZoom();
  const satellite = state.basemap === "satellite";
  const mercator = state.projection === "mercator";
  const detailsOpen = Boolean(state.detailsId);
  const rules = {
    place_country_major: !detailsOpen && (mercator ? zoom >= 2.05 : zoom >= 2.15) && zoom < 5.6,
    place_country_minor: !detailsOpen && zoom >= 5.3 && zoom < 6.4,
    place_country_other: false,
    place_state: zoom >= (detailsOpen ? 5.2 : 6.1) && zoom < 8.2,
    place_city_large: zoom >= (detailsOpen ? 5.8 : 6.8) && zoom < 9.0,
    place_city: zoom >= (detailsOpen ? 7.2 : 8.2) && zoom < 9.8,
    place_town: zoom >= 9.4 && zoom < 10.8,
    place_village: false,
    place_suburb: false,
    place_other: false,
    water_name: zoom >= 6.2 && !satellite
  };
  Object.entries(rules).forEach(([id, visible]) => {
    if (!state.map.getLayer(id)) return;
    state.map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
  });
  const keyOnly = zoom < (mercator ? 2.6 : 3.35);
  const names = KEY_COUNTRIES.slice();
  const selected = state.events.find((event) => event.id === state.detailsId);
  ["place_country_major", "place_country_minor"].forEach((id) => {
    if (!state.map.getLayer(id)) return;
    if (!state.baseFilters) state.baseFilters = {};
    if (!(id in state.baseFilters)) state.baseFilters[id] = state.map.getLayer(id).filter || null;
    const original = state.baseFilters[id];
    const nameExpr = ["coalesce", ["get", "name:en"], ["get", "name_en"], ["get", "name"], ""];
    const clauses = [];
    if (original) clauses.push(original);
    if (keyOnly) clauses.push(["in", nameExpr, ["literal", names]]);
    if (selected) clauses.push(["!=", nameExpr, selected.country]);
    const next = clauses.length === 0 ? null : clauses.length === 1 ? clauses[0] : ["all", ...clauses];
    try { state.map.setFilter(id, next); } catch { /* keep style filter */ }
  });
  hideNoisyLayers();
  forceEnglishLabels();
}

function warmDarkStyle(style) {
  style.layers.forEach((layer) => {
    if (layer.type === "symbol" && layer.layout && layer.layout["text-field"] && !(Array.isArray(layer.layout["text-field"]) && layer.layout["text-field"][0] === "to-string")) {
      layer.layout["text-field"] = ENGLISH_FIELD;
      delete layer.layout["icon-image"];
      layer.paint = layer.paint || {};
      layer.paint["text-color"] = layer.id.includes("country") ? "#d9cbb6" : "#b7aa9b";
      layer.paint["text-halo-color"] = "rgba(7,6,5,0.9)";
      layer.paint["text-halo-width"] = 1.1;
      layer.paint["text-opacity"] = layer.id.includes("country") ? 0.86 : 0.72;
    }
    if (layer.paint && layer.paint["fill-pattern"]) delete layer.paint["fill-pattern"];
    if (layer.id === "background") layer.paint["background-color"] = "#1a1612";
    if (layer.id === "water") layer.paint["fill-color"] = "#0c1218";
    if (layer.id.startsWith("boundary")) {
      const previous = layer.filter;
      const landOnly = ["!=", ["get", "maritime"], 1];
      layer.filter = previous ? ["all", previous, landOnly] : landOnly;
      layer.paint = layer.paint || {};
      layer.paint["line-color"] = layer.id === "boundary_state" ? "#4a4036" : "#6f5d4a";
      layer.paint["line-opacity"] = layer.id === "boundary_state" ? 0.35 : 0.55;
    }
    if (layer.id === "highway_name_motorway" || layer.id === "highway_name_other") {
      layer.layout = layer.layout || {};
      layer.layout.visibility = "none";
    }
    if (layer.type === "line" && /^(highway|road|bridge|tunnel)/.test(layer.id)) {
      layer.paint = layer.paint || {};
      const major = layer.id.includes("motorway") || layer.id.includes("major");
      layer.paint["line-opacity"] = major ? 0.42 : 0.28;
      layer.paint["line-color"] = layer.id.includes("casing") ? "#2a241e" : major ? "#6a5846" : "#4a3d32";
    }
  });
  return style;
}

function applyBasemap() {
  if (!state.map || !state.styleReady) return;
  const satellite = state.basemap === "satellite";
  if (state.map.getLayer("satellite")) {
    state.map.setLayoutProperty("satellite", "visibility", satellite ? "visible" : "none");
    try {
      state.map.setPaintProperty("satellite", "raster-saturation", -0.42);
      state.map.setPaintProperty("satellite", "raster-contrast", -0.08);
      state.map.setPaintProperty("satellite", "raster-brightness-max", 0.66);
      state.map.setPaintProperty("satellite", "raster-opacity", 0.9);
    } catch { /* raster paint is optional */ }
  }
  state.map.getStyle().layers.forEach((layer) => {
    if (layer.id === "satellite") return;
    if (layer.type === "fill" || layer.type === "background" || layer.type === "fill-extrusion") {
      state.map.setLayoutProperty(layer.id, "visibility", satellite ? "none" : "visible");
    }
    if (layer.type === "line") {
      const keepBorder = layer.id.startsWith("boundary_country");
      const mapLine = layer.id.startsWith("boundary") || layer.id.startsWith("waterway");
      state.map.setLayoutProperty(layer.id, "visibility", satellite ? (keepBorder ? "visible" : "none") : (mapLine || layer.id.startsWith("highway") || layer.id.startsWith("road") ? "visible" : "none"));
      if (satellite && keepBorder) {
        try {
          state.map.setPaintProperty(layer.id, "line-opacity", 0.28);
          state.map.setPaintProperty(layer.id, "line-color", "#f0e2cc");
        } catch { /* ignore */ }
      }
    }
    if (layer.type === "symbol") {
      try {
        state.map.setPaintProperty(layer.id, "text-color", satellite ? "#fff8ec" : (layer.id.includes("country") ? "#d9cbb6" : "#b7aa9b"));
        state.map.setPaintProperty(layer.id, "text-halo-color", satellite ? "rgba(0,0,0,0.92)" : "rgba(7,6,5,0.9)");
        state.map.setPaintProperty(layer.id, "text-halo-width", satellite ? 1.6 : 1.1);
        state.map.setPaintProperty(layer.id, "text-opacity", satellite ? 0.96 : (layer.id.includes("country") ? 0.86 : 0.78));
      } catch { /* some symbol layers have no text */ }
    }
  });
  if (!satellite) {
    state.map.getStyle().layers.forEach((layer) => {
      if (layer.type === "line" && layer.id.startsWith("boundary")) {
        try {
          state.map.setPaintProperty(layer.id, "line-opacity", layer.id === "boundary_state" ? 0.35 : 0.55);
          state.map.setPaintProperty(layer.id, "line-color", layer.id === "boundary_state" ? "#4a4036" : "#6f5d4a");
        } catch { /* ignore */ }
      }
    });
  }
  applyLabelDensity();
  $("#btnMap").classList.toggle("is-on", !satellite);
  $("#btnSat").classList.toggle("is-on", satellite);
  $("#btnMap").setAttribute("aria-pressed", satellite ? "false" : "true");
  $("#btnSat").setAttribute("aria-pressed", satellite ? "true" : "false");
}

function applyProjection(reframe) {
  if (!state.map) return;
  state.map.setProjection({ type: state.projection === "globe" ? "globe" : "mercator" });
  state.map.setMinZoom(state.projection === "globe" ? (window.innerWidth <= 860 ? 0.45 : 0.7) : 0.2);
  try { state.map.setRenderWorldCopies(state.projection !== "mercator"); } catch { /* optional */ }
  if (state.projection === "globe") {
    try {
      state.map.setSky({
        "sky-color": "#050403",
        "horizon-color": "#1c1612",
        "fog-color": "#0b0908",
        "sky-horizon-blend": 0.7,
        "horizon-fog-blend": 0.5,
        "fog-ground-blend": 0.85,
        "atmosphere-blend": 0.85
      });
    } catch { /* sky is optional */ }
  }
  $("#btn3d").classList.toggle("is-on", state.projection === "globe");
  $("#btn2d").classList.toggle("is-on", state.projection === "mercator");
  $("#btn3d").setAttribute("aria-pressed", state.projection === "globe" ? "true" : "false");
  $("#btn2d").setAttribute("aria-pressed", state.projection === "mercator" ? "true" : "false");
  if (reframe) {
    state.userMoved = false;
    frameHero(true);
    state.map.once("idle", () => {
      if (!state.userMoved && state.projection === "mercator") frameHero(false);
    });
  }
}

function stopIdle() { state.idle = false; }

function startIdleSpin() {
  let last = performance.now();
  const tick = (now) => {
    const dt = now - last;
    last = now;
    if (state.idle && state.map && state.projection === "globe" && !state.map.isMoving() && (currentPath() === "/" )) {
      const center = state.map.getCenter();
      center.lng += (4.2 * dt) / 1000;
      state.map.jumpTo({ center, padding: mapPadding() });
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function zoomBy(delta) {
  if (!state.map) return;
  stopIdle();
  state.userMoved = true;
  state.map.easeTo({
    zoom: Math.max(state.map.getMinZoom(), Math.min(state.map.getMaxZoom(), state.map.getZoom() + delta)),
    duration: REDUCE_MOTION ? 0 : 240
  });
}

function setPanelCollapsed(collapsed) {
  state.panelCollapsed = collapsed;
  $("#mapView").classList.toggle("panel-collapsed", collapsed);
  $("#collapsePanel").setAttribute("aria-expanded", collapsed ? "false" : "true");
  $("#collapsePanel").setAttribute("aria-label", collapsed ? "Show incidents" : "Hide incidents");
  $("#reopenPanel").hidden = !collapsed;
  syncMapChrome();
  if (state.map) window.setTimeout(() => frameHero(true), 40);
}

function resetFilters() {
  state.query = "";
  state.showLive = true;
  state.showEarlier = true;
  state.hiddenTypes = new Set();
  state.country = "";
  state.from = RANGE_START;
  state.to = RANGE_END;
  state.typeMenuOpen = false;
  refreshDataViews();
}

function bindUi() {
  $("#collapsePanel").onclick = () => setPanelCollapsed(true);
  $("#reopenPanel").onclick = () => setPanelCollapsed(false);
  $("#searchInput").oninput = () => {
    state.query = $("#searchInput").value;
    refreshDataViews();
  };
  $("#filterToggle").onclick = () => {
    state.filtersOpen = !state.filtersOpen;
    if (!state.filtersOpen) state.typeMenuOpen = false;
    syncFilterUi();
  };
  bindFilterPanel($("#filterPanel"));
  $("#feed").onclick = (ev) => {
    const item = ev.target.closest("[data-id]");
    if (item) openIncident(item.dataset.id);
  };
  $("#pageView").onclick = (ev) => {
    const item = ev.target.closest("[data-id]");
    if (item) {
      openIncident(item.dataset.id);
      return;
    }
    const jump = ev.target.closest("[data-jump]");
    if (jump) {
      const target = document.getElementById(jump.dataset.jump);
      if (target) target.scrollIntoView({ behavior: REDUCE_MOTION ? "auto" : "smooth", block: "start" });
      return;
    }
    if (ev.target.closest("[data-filter-panel], .page-tools, .multi-option")) return;
    const typeBtn = ev.target.closest(".insight-hit[data-type]");
    if (typeBtn && currentPath() === "/insights") {
      state.hiddenTypes = new Set(allTypes().filter((type) => type !== typeBtn.dataset.type));
      refreshDataViews();
      return;
    }
    const countryBtn = ev.target.closest(".insight-hit[data-country]");
    if (countryBtn && currentPath() === "/insights") {
      state.country = countryBtn.dataset.country;
      refreshDataViews();
    }
  };
  const card = $("#hoverCard");
  card.onclick = () => { if (state.hoverId) openIncident(state.hoverId); };
  card.onmouseenter = () => clearTimeout(state.hideTimer);
  card.onmouseleave = () => scheduleHideCard();
  $("#btn3d").onclick = () => { state.projection = "globe"; applyProjection(true); };
  $("#btn2d").onclick = () => { state.projection = "mercator"; stopIdle(); applyProjection(true); };
  $("#btnMap").onclick = () => { state.basemap = "map"; applyBasemap(); };
  $("#btnSat").onclick = () => { state.basemap = "satellite"; applyBasemap(); };
  $("#zoomIn").onclick = () => zoomBy(1.35);
  $("#zoomOut").onclick = () => zoomBy(-1.35);
  $("#map").addEventListener("click", (ev) => {
    if (ev.target.closest(".bam-marker") || ev.target.closest(".hover-card")) return;
    hideCard();
    if (state.detailsId) {
      closeDetails();
      if (currentPath().startsWith("/event/")) navigate("/");
    }
  });
  document.addEventListener("click", (ev) => {
    const link = ev.target.closest("a[href]");
    if (link && !ev.defaultPrevented && !link.target && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey && ev.button === 0) {
      const url = new URL(link.href, location.href);
      if (url.origin === location.origin && !link.hasAttribute("download")) {
        ev.preventDefault();
        navigate(url.pathname);
        return;
      }
    }
    if (!state.typeMenuOpen) return;
    const path = typeof ev.composedPath === "function" ? ev.composedPath() : [];
    const inside = path.some((node) => node instanceof Element && (node.id === "typeMulti" || node.matches("[data-type-btn], [data-type-menu], .multi")));
    if (inside || (ev.target instanceof Element && ev.target.closest("#typeMulti, [data-type-btn], [data-type-menu], .multi"))) return;
    state.typeMenuOpen = false;
    syncFilterUi();
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape") return;
    if (state.typeMenuOpen) {
      state.typeMenuOpen = false;
      syncFilterUi();
      return;
    }
    if (state.detailsId) {
      closeDetails();
      if (currentPath().startsWith("/event/")) navigate("/");
      return;
    }
    hideCard();
  });
  window.addEventListener("popstate", route);
  window.addEventListener("hashchange", route);
  window.addEventListener("resize", () => {
    syncMapChrome();
    if (state.map && !state.userMoved) frameHero(false);
    else if (state.map) {
      state.map.resize();
      state.map.setPadding(mapPadding());
    }
  });
}

async function loadStyle() {
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(STYLE_URL);
      if (!response.ok) throw new Error("Map style unavailable");
      return warmDarkStyle(await response.json());
    } catch (err) {
      lastError = err;
      await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
    }
  }
  throw lastError || new Error("Map style unavailable");
}

async function createMap() {
  const style = await loadStyle();
  const map = new MapLibreMap({
    container: "map",
    style,
    center: [12, 18],
    zoom: 1.8,
    minZoom: window.innerWidth <= 860 ? 0.45 : 0.7,
    renderWorldCopies: false,
    maxZoom: 12,
    attributionControl: false,
    dragRotate: true,
    pitchWithRotate: false,
    canvasContextAttributes: { antialias: true }
  });
  state.map = map;
  map.scrollZoom.setWheelZoomRate(1 / 90);
  map.scrollZoom.setZoomRate(1 / 35);
  map.on("style.load", () => {
    state.styleReady = true;
    applyProjection(false);
    if (!map.getSource("satellite")) {
      map.addSource("satellite", {
        type: "raster",
        tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
        tileSize: 256,
        maxzoom: 18,
        attribution: "Esri"
      });
    }
    if (!map.getLayer("satellite")) {
      const firstSymbol = map.getStyle().layers.find((layer) => layer.type === "symbol");
      map.addLayer({
        id: "satellite",
        type: "raster",
        source: "satellite",
        layout: { visibility: "none" }
      }, firstSymbol ? firstSymbol.id : undefined);
    }
    applyBasemap();
    frameHero(false);
    drawMarkers(filteredEvents());
    const loading = $("#mapLoading");
    if (loading) loading.hidden = true;
  });
  map.on("move", () => {
    $("#statusZoom").textContent = "Zoom " + map.getZoom().toFixed(1);
  });
  map.on("moveend", () => {
    applyLabelDensity();
    if (!state.idle) drawMarkers(filteredEvents());
    if (state.hoverId && !$("#hoverCard").hidden) {
      const event = state.events.find((item) => item.id === state.hoverId);
      if (event) showCard(event, state.cardPinned);
    }
  });
  map.on("zoomend", () => {
    applyLabelDensity();
    drawMarkers(filteredEvents());
  });
  map.on("mousemove", (ev) => {
    const coords = $("#statusCoords");
    coords.hidden = false;
    coords.textContent = ev.lngLat.lat.toFixed(2) + "°, " + ev.lngLat.lng.toFixed(2) + "°";
  });
  map.getCanvas().addEventListener("mouseleave", () => {
    const coords = $("#statusCoords");
    coords.hidden = true;
    coords.textContent = "";
  });
  map.on("dragstart", () => { stopIdle(); state.userMoved = true; });
  map.on("zoomstart", () => { stopIdle(); });
  map.on("mousedown", stopIdle);
  map.on("touchstart", stopIdle);
  map.on("wheel", () => { stopIdle(); state.userMoved = true; });
  startIdleSpin();
}

async function boot() {
  applyBrand();
  bindUi();
  if (window.matchMedia("(max-width: 860px)").matches) setPanelCollapsed(true);
  try {
    const [events, incidents] = await Promise.all([
      fetch("/data/events.json").then((r) => r.json()),
      fetch("/data/incidents.json").then((r) => r.json())
    ]);
    state.events = events.concat(incidents).filter(inScope);
    refreshDataViews();
    await createMap();
    route();
  } catch (err) {
    $("#signalReadout").textContent = "Incidents could not be loaded.";
    const loading = $("#mapLoading");
    if (loading) loading.textContent = "The map could not be loaded.";
    console.error(err);
  }
}

boot();
