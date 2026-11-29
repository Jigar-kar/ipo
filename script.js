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
const REFRESH_INTERVAL = 5 * 60 * 1000;

// ✅ STORE ALL DATA SEPARATELY
let ipoStore = {
  open: [],
  upcoming: [],
  closed: []
};

let currentStatus = "open";
let isLoading = false;
let hasLoadedData = false;
const STATUS_LABELS = {
  open: "Open",
  upcoming: "Upcoming",
  closed: "Closed"
};

async function fetchIpos(status) {
  const response = await fetch(API_BASE + ENDPOINTS[status], {
    headers: { "X-RapidAPI-Key": RAPID_API_KEY, "X-RapidAPI-Host": RAPID_API_HOST }
  });
  if (!response.ok) {
    throw new Error(`${STATUS_LABELS[status]} IPO request failed (${response.status})`);
  }

  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error(`${STATUS_LABELS[status]} IPO response was not a list`);
  }
  return filterUnique(data);
}

function setRefreshStatus(text, state = "ready") {
  const status = document.getElementById("last-updated");
  status.textContent = text;
  status.dataset.state = state;
}

// Refreshes all lists together so each tab reflects the same feed update.
async function loadAllIpos({ background = false } = {}) {
  if (isLoading) return;
  isLoading = true;

  const container = document.getElementById("ipo-data");
  const refreshButton = document.getElementById("refresh-btn");
  refreshButton.disabled = true;
  refreshButton.textContent = "Refreshing";
  container.setAttribute("aria-busy", "true");
  if (!hasLoadedData && !background) {
    container.replaceChildren();
    const loadingMessage = document.createElement("p");
    loadingMessage.className = "loading-state";
    loadingMessage.setAttribute("role", "status");
    loadingMessage.textContent = "Loading IPO data";
    container.append(loadingMessage);
  }

  try {
    const [openData, upcomingData, closedData] = await Promise.all([
      fetchIpos("open"),
      fetchIpos("upcoming"),
      fetchIpos("closed")
    ]);

    ipoStore.open = openData;
    ipoStore.upcoming = upcomingData;
    ipoStore.closed = closedData;
    hasLoadedData = true;
    renderIpos(ipoStore[currentStatus]);
    setRefreshStatus(`Updated ${new Intl.DateTimeFormat("en-IN", {
      hour: "numeric",
      minute: "2-digit"
    }).format(new Date())} · auto-refreshes every 5 min`);
  } catch (err) {
    if (!hasLoadedData) {
      container.replaceChildren();
      const errorMessage = document.createElement("p");
      errorMessage.className = "error-state";
      errorMessage.setAttribute("role", "alert");
      errorMessage.textContent = `Failed to load IPO data: ${err.message}`;
      container.append(errorMessage);
    }
    setRefreshStatus(
      hasLoadedData ? "Refresh failed · showing last available data" : "Could not load the latest feed",
      "error"
    );
  } finally {
    isLoading = false;
    container.setAttribute("aria-busy", "false");
    refreshButton.disabled = false;
    refreshButton.textContent = "Refresh";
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
      { label: "Listing gain", value: listingGain, className: "metric--gain", tone: gainTone },
      {
        label: "Expected GMP",
        value: formatMarketValue(ipo, [
          "expectedGmp", "expected_gmp", "gmp", "greyMarketPremium",
          "grey_market_premium", "greyMarketPremiumValue"
        ]),
        className: "metric--gain",
        tone: "positive"
      },
      {
        label: "Live market price",
        value: formatMarketValue(ipo, [
          "liveMarketPrice", "live_market_price", "marketPrice",
          "market_price", "currentPrice", "current_price", "ltp", "lastTradedPrice"
        ])
      }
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

function formatMarketValue(ipo, keys) {
  const rawValue = keys.map((key) => ipo[key]).find((value) =>
    value !== null && value !== undefined && String(value).trim() !== ""
  );
  if (rawValue === undefined) return "Not available";

  if (typeof rawValue === "number" && Number.isFinite(rawValue)) {
    return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(rawValue)}`;
  }
  const textValue = String(rawValue).trim();
  if (/^[+-]?\d+(\.\d+)?$/.test(textValue)) {
    return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(Number(textValue))}`;
  }
  return textValue;
}

// ✅ ✅ TAB SWITCHING (NO API CALL)
document.addEventListener("click", (e) => {
  if (!(e.target instanceof Element)) return;
  if (e.target.closest("#refresh-btn")) {
    loadAllIpos({ background: hasLoadedData });
    return;
  }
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
  loadAllIpos();
  window.setInterval(() => loadAllIpos({ background: true }), REFRESH_INTERVAL);
});
