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

let currentStatus = "closed";
let isLoading = false;

// ✅ ✅ FETCH ALL IPOs ONCE
async function loadAllIposOnce() {
  if (isLoading) return;
  isLoading = true;

  const container = document.getElementById("ipo-data");
  container.innerHTML = "⏳ Loading all IPO data...";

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
    container.innerHTML = `
      <p style="color:red;">
        ❌ Failed to load IPO data<br>
        ${err.message}
      </p>
    `;
  } finally {
    isLoading = false;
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
  container.innerHTML = "";

  if (!ipos.length) {
    container.innerHTML = "<p>⚠️ No IPOs found.</p>";
    return;
  }

  let html = "";

  ipos.forEach((ipo) => {
    const name = ipo.name || "N/A";
    const symbol = ipo.symbol || "—";
    const ipoDate = ipo.ipoDate || "—";
    const listingDate = ipo.listingDate || "—";
    const priceRange = ipo.priceRange || "—";
    const logo = ipo.logo || "";
    const listingGain =
      ipo.listingGain === null || ipo.listingGain === undefined
        ? "Not Listed"
        : ipo.listingGain + "%";

    html += `
      <div class="ipo-box">
        <div style="display:flex;align-items:center;gap:10px;">
          ${logo ? `<img src="${logo}" width="50" height="50" style="border-radius:8px;">` : ""}
          <div>
            <strong>${name}</strong>
            <div style="font-size:12px;color:#555;">(${symbol})</div>
          </div>
        </div>

        <p><b>💰 Price Band:</b> ${priceRange}</p>
        <p><b>📅 IPO Dates:</b> ${ipoDate}</p>
        <p><b>📈 Listing Date:</b> ${listingDate}</p>
        <p><b>🚀 Listing Gain:</b> ${listingGain}</p>
      </div>
    `;
  });

  container.innerHTML = html;
}

// ✅ ✅ TAB SWITCHING (NO API CALL)
document.addEventListener("click", (e) => {
  if (!e.target.classList.contains("tab-btn")) return;

  document.querySelectorAll(".tab-btn").forEach(btn =>
    btn.classList.remove("active")
  );
  e.target.classList.add("active");

  currentStatus = e.target.dataset.status;
  renderIpos(ipoStore[currentStatus]);
});

// ✅ ✅ LOAD ONCE ON PAGE LOAD
document.addEventListener("DOMContentLoaded", () => {
  loadAllIposOnce();
});
