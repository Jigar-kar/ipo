// ✅ USE YOUR NEW KEY HERE (DO NOT SHARE IT)
const RAPID_API_KEY = "ee5aff82f1mshd600aa8f98dfccap19a60ejsn2fdbb995ba39";
const RAPID_API_HOST = "indian-ipos1.p.rapidapi.com";
const API_BASE = "https://indian-ipos1.p.rapidapi.com";

const IPO_FEED_PATH = "/";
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

async function fetchAllIpos() {
  const response = await fetch(API_BASE + IPO_FEED_PATH, {
    headers: { "X-RapidAPI-Key": RAPID_API_KEY, "X-RapidAPI-Host": RAPID_API_HOST }
  });
  if (!response.ok) {
    throw new Error(`IPO feed request failed (${response.status})`);
  }

  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("IPO feed response was not a list");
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
  refreshButton.classList.add("is-refreshing");
  refreshButton.setAttribute("aria-label", "Refreshing IPO data");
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
    const allIpos = await fetchAllIpos();
    ipoStore.open = allIpos.filter((ipo) => hasIpoStatus(ipo, "open"));
    ipoStore.upcoming = allIpos.filter((ipo) => hasIpoStatus(ipo, "upcoming"));
    ipoStore.closed = allIpos.filter((ipo) => hasIpoStatus(ipo, "closed"));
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
    refreshButton.classList.remove("is-refreshing");
    refreshButton.setAttribute("aria-label", "Refresh IPO data");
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

function hasIpoStatus(ipo, requestedStatus) {
  const rawStatus = getFirstValue(ipo, ["status", "ipoStatus", "issueStatus"]);
  const status = normalizeFieldName(rawStatus || "");

  if (requestedStatus === "open") {
    return status === "active" || (status.includes("open") && !status.includes("upcoming"));
  }
  if (requestedStatus === "upcoming") {
    return status.includes("upcoming") || status === "announced";
  }
  return status.startsWith("closed")
    || status === "listed"
    || status === "completed"
    || status === "expired";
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
    const ipoDate = getIpoDates(ipo);
    const listingDate = formatDateValue(getFirstValue(ipo, [
      "listingDate", "listing_date", "expectedListingDate", "listing"
    ])) || "Not available";
    const priceRange = getPriceRange(ipo);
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
        value: formatMarketValue(getGmpValue(ipo)),
        className: "metric--gain",
        tone: "positive"
      },
      {
        label: "Live market price",
        value: formatMarketValue(getMarketPrice(ipo))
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

function normalizeFieldName(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]/g, "");
}

function getFirstValue(record, keys) {
  if (!record || typeof record !== "object") return undefined;
  const entries = Object.entries(record);

  for (const wantedKey of keys) {
    const normalizedWantedKey = normalizeFieldName(wantedKey);
    for (const [key, value] of entries) {
      if (normalizeFieldName(key) === normalizedWantedKey
        && value !== null
        && value !== undefined
        && !["", "-", "—", "n/a", "na", "not available", "null", "undefined"]
          .includes(String(value).trim().toLowerCase())) {
        return value;
      }
    }
  }
  return undefined;
}

function formatDateValue(value) {
  if (value === null || value === undefined || String(value).trim() === "") return "";
  const text = String(value).trim();
  const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!isoDate) return text;

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(new Date(Number(isoDate[1]), Number(isoDate[2]) - 1, Number(isoDate[3])));
}

function getIpoDates(ipo) {
  const directDate = getFirstValue(ipo, [
    "ipoDate", "ipoDates", "issueDate", "dateRange", "biddingDate"
  ]);
  if (directDate !== undefined && typeof directDate !== "object") {
    return formatDateValue(directDate);
  }

  const startDate = getFirstValue(ipo, [
    "startDate", "issueStartDate", "offerStartDate", "biddingStartDate",
    "bidStartDate", "openDate", "subscriptionStartDate"
  ]);
  const endDate = getFirstValue(ipo, [
    "endDate", "issueEndDate", "offerEndDate", "biddingEndDate",
    "bidEndDate", "closeDate", "subscriptionEndDate"
  ]);
  const formattedStart = formatDateValue(startDate);
  const formattedEnd = formatDateValue(endDate);
  if (formattedStart && formattedEnd) return `${formattedStart} – ${formattedEnd}`;
  return formattedStart || formattedEnd || "Not available";
}

function getPriceRange(ipo) {
  const price = getFirstValue(ipo, ["priceRange", "priceBand", "price", "issuePrice"]);
  if (price !== undefined && typeof price !== "object") {
    return typeof price === "number" ? formatCurrency(price) : String(price);
  }

  const priceObject = price && typeof price === "object" ? price : ipo;
  const minimum = getFirstValue(priceObject, [
    "minPrice", "minimumPrice", "minOfferPrice", "lowerPrice", "floorPrice", "min", "low"
  ]);
  const maximum = getFirstValue(priceObject, [
    "maxPrice", "maximumPrice", "maxOfferPrice", "upperPrice", "capPrice", "max", "high"
  ]);
  if (minimum !== undefined && maximum !== undefined) {
    return `${formatCurrency(minimum)} – ${formatCurrency(maximum)}`;
  }
  if (minimum !== undefined || maximum !== undefined) {
    return formatCurrency(minimum ?? maximum);
  }
  return "Not available";
}

function getGmpValue(ipo) {
  const gmp = getFirstValue(ipo, [
    "expectedGmp", "gmpPrice", "gmpValue", "currentGmp",
    "greyMarketPremium", "greyMarketPremiumValue", "gmp"
  ]);
  if (gmp === undefined || typeof gmp !== "object") return gmp;

  const aggregations = getFirstValue(gmp, ["aggregations", "aggregate", "summary"]);
  const aggregateValue = getFirstValue(aggregations, [
    "mean", "average", "median", "mode", "current", "latest", "gmpPrice", "price", "value"
  ]);
  if (aggregateValue !== undefined) return aggregateValue;

  const directValue = getFirstValue(gmp, [
    "expectedGmp", "gmpPrice", "current", "latest", "price", "value"
  ]);
  if (directValue !== undefined) return directValue;

  const sources = getFirstValue(gmp, ["sources"]);
  if (Array.isArray(sources) && sources.length > 0) {
    return getFirstValue(sources[0], ["gmpPrice", "price", "value"]);
  }
  return undefined;
}

function getMarketPrice(ipo) {
  const price = getFirstValue(ipo, [
    "liveMarketPrice", "marketPrice", "currentMarketPrice", "currentPrice",
    "lastTradedPrice", "lastTradePrice", "latestPrice", "listingPrice",
    "ltp", "cmp", "sharePrice"
  ]);
  if (price !== undefined) {
    if (typeof price !== "object") return price;
    const nestedPrice = getFirstValue(price, ["price", "ltp", "lastPrice", "current", "value"]);
    if (nestedPrice !== undefined) return nestedPrice;
  }

  const quote = getFirstValue(ipo, ["quote", "marketData", "market"]);
  return getFirstValue(quote, [
    "liveMarketPrice", "marketPrice", "currentPrice", "lastTradedPrice", "ltp", "cmp", "price"
  ]);
}

function formatCurrency(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value)}`;
  }
  const text = String(value).trim();
  if (/^[+-]?\d+(\.\d+)?$/.test(text)) {
    return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(Number(text))}`;
  }
  return text;
}

function formatMarketValue(rawValue) {
  if (rawValue === undefined) return "Not available";
  const textValue = String(rawValue).trim();
  return formatCurrency(textValue);
}

// ✅ ✅ TAB SWITCHING (NO API CALL)
document.addEventListener("click", (e) => {
  if (!(e.target instanceof Element)) return;
  if (e.target.closest("#refresh-btn")) {
    loadAllIpos({ background: hasLoadedData });
    return;
  }
  const selectedTab = e.target.closest(".tab-btn");
  if (!selectedTab || !Object.prototype.hasOwnProperty.call(STATUS_LABELS, selectedTab.dataset.status)) return;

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
