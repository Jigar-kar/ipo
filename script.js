// ✅ USE YOUR NEW KEY HERE (DO NOT SHARE IT)
const RAPID_API_KEY = "ee5aff82f1mshd600aa8f98dfccap19a60ejsn2fdbb995ba39";
const RAPID_API_HOST = "indian-ipos1.p.rapidapi.com";
const API_BASE = "https://indian-ipos1.p.rapidapi.com";

// ✅ API ENDPOINTS
const ENDPOINTS = {
  open: "/open-ipos",
  upcoming: "/upcoming-ipos",
  closed: "/closed-ipos"
};

// ✅ STORE ALL DATA SEPARATELY
let ipoStore = {
  open: [],
  upcoming: [],
  closed: []
};

let currentStatus = "open";
let isLoading = false;
const STATUS_LABELS = {
  open: "Open",
  upcoming: "Upcoming",
  closed: "Closed"
};

// ✅ ✅ FETCH ALL IPOs ONCE
async function loadAllIposOnce() {
  if (isLoading) return;
  isLoading = true;

  const container = document.getElementById("ipo-data");
  container.setAttribute("aria-busy", "true");
  container.replaceChildren();
  const loadingMessage = document.createElement("p");
  loadingMessage.className = "loading-state";
  loadingMessage.setAttribute("role", "status");
  loadingMessage.textContent = "Loading IPO data";
  container.append(loadingMessage);

  try {
    // ✅ FETCH ALL THREE IN PARALLEL
    const [openRes, upcomingRes, closedRes] = await Promise.all([
      fetch(API_BASE + ENDPOINTS.open, {
        headers: { "X-RapidAPI-Key": RAPID_API_KEY, "X-RapidAPI-Host": RAPID_API_HOST }
      }),
      fetch(API_BASE + ENDPOINTS.upcoming, {
        headers: { "X-RapidAPI-Key": RAPID_API_KEY, "X-RapidAPI-Host": RAPID_API_HOST }
      }),
      fetch(API_BASE + ENDPOINTS.closed, {
        headers: { "X-RapidAPI-Key": RAPID_API_KEY, "X-RapidAPI-Host": RAPID_API_HOST }
      })
    ]);

    const openData = JSON.parse(await openRes.text());
    const upcomingData = JSON.parse(await upcomingRes.text());
    const closedData = JSON.parse(await closedRes.text());

    ipoStore.open = filterUnique(Array.isArray(openData) ? openData : []);
    ipoStore.upcoming = filterUnique(Array.isArray(upcomingData) ? upcomingData : []);
    ipoStore.closed = filterUnique(Array.isArray(closedData) ? closedData : []);

    // ✅ SHOW DEFAULT TAB
    renderIpos(ipoStore[currentStatus]);

  } catch (err) {
    container.replaceChildren();
    const errorMessage = document.createElement("p");
    errorMessage.className = "error-state";
    errorMessage.setAttribute("role", "alert");
    errorMessage.textContent = `Failed to load IPO data: ${err.message}`;
    container.append(errorMessage);
  } finally {
    isLoading = false;
    container.setAttribute("aria-busy", "false");
  }
}

// ✅ ✅ REMOVE DUPLICATES FUNCTION
function filterUnique(ipos) {
  const map = new Map();
  ipos.forEach(ip => {
    const key = `${ip.symbol || ""}_${ip.name || ""}`;
    if (!map.has(key)) map.set(key, ip);
  });
  return [...map.values()];
}

// ✅ ✅ RENDER FUNCTION
function renderIpos(ipos) {
  const container = document.getElementById("ipo-data");
  container.replaceChildren();
  container.setAttribute("aria-busy", "false");

  if (!ipos.length) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "empty-state";
    emptyMessage.textContent = `No ${STATUS_LABELS[currentStatus].toLowerCase()} IPOs found`;
    container.append(emptyMessage);
    return;
  }

  ipos.forEach((ipo) => {
    const name = ipo.name || "N/A";
    const symbol = ipo.symbol || "—";
    const ipoDate = ipo.ipoDate || "—";
    const listingDate = ipo.listingDate || "—";
    const priceRange = ipo.priceRange || "—";
    const listingGain = ipo.listingGain === null || ipo.listingGain === undefined
      ? "Not listed"
      : `${ipo.listingGain}%`;
    const card = document.createElement("article");
    card.className = "ipo-box";
    card.dataset.status = currentStatus;

    const header = document.createElement("header");
    header.className = "ipo-header";
    const company = document.createElement("div");
    company.className = "ipo-company";

    if (typeof ipo.logo === "string" && /^https?:\/\//i.test(ipo.logo)) {
      const logo = document.createElement("img");
      logo.className = "company-logo";
      logo.src = ipo.logo;
      logo.alt = "";
      logo.loading = "lazy";
      company.append(logo);
    }

    const identity = document.createElement("div");
    const companyName = document.createElement("h3");
    companyName.className = "ipo-name";
    companyName.textContent = name;
    const companySymbol = document.createElement("p");
    companySymbol.className = "symbol";
    companySymbol.textContent = symbol;
    identity.append(companyName, companySymbol);
    company.append(identity);

    const status = document.createElement("span");
    status.className = "ipo-status";
    status.textContent = STATUS_LABELS[currentStatus];
    header.append(company, status);

    const metrics = document.createElement("div");
    metrics.className = "ipo-metrics";
    const gainValue = Number.parseFloat(String(ipo.listingGain).replace("%", "").trim());
    const gainTone = Number.isFinite(gainValue)
      ? gainValue > 0 ? "positive" : gainValue < 0 ? "negative" : "neutral"
      : "neutral";
    const fields = [
      { label: "IPO dates", value: ipoDate },
      { label: "Price band", value: priceRange },
      { label: "Listing date", value: listingDate },
      { label: "Listing gain", value: listingGain, className: "metric--gain", tone: gainTone }
    ];

    fields.forEach((field) => {
      const metric = document.createElement("div");
      metric.className = `ipo-metric ${field.className || ""}`.trim();
      if (field.tone) metric.dataset.tone = field.tone;

      const label = document.createElement("span");
      label.className = "metric-label";
      label.textContent = field.label;
      const value = document.createElement("strong");
      value.className = "metric-value";
      value.textContent = field.value;
      metric.append(label, value);
      metrics.append(metric);
    });

    card.append(header, metrics);
    container.append(card);
  });
}

// ✅ ✅ TAB SWITCHING (NO API CALL)
document.addEventListener("click", (e) => {
  if (!(e.target instanceof Element)) return;
  const selectedTab = e.target.closest(".tab-btn");
  if (!selectedTab || !Object.prototype.hasOwnProperty.call(ENDPOINTS, selectedTab.dataset.status)) return;

  document.querySelectorAll(".tab-btn").forEach((button) => {
    const isActive = button === selectedTab;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  currentStatus = selectedTab.dataset.status;
  document.getElementById("board-title").textContent = `${STATUS_LABELS[currentStatus]} IPOs`;
  renderIpos(ipoStore[currentStatus]);
});

// ✅ ✅ LOAD ONCE ON PAGE LOAD
document.addEventListener("DOMContentLoaded", () => {
  loadAllIposOnce();
});
