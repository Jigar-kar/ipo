// ✅ USE YOUR NEW KEY HERE (DO NOT SHARE IT)
const RAPID_API_KEY = "6da69c857cmsh9d865a68d85ea64p164002jsnfc5eb88b056a";
const RAPID_API_HOST = "indian-ipos1.p.rapidapi.com";
const API_BASE = "https://indian-ipos1.p.rapidapi.com";

// ✅ Tab mapping
const ENDPOINTS = {
  open: "/open-ipos",
  upcoming: "/upcoming-ipos",
  closed: "/closed-ipos"
};

let currentStatus = "closed";
let isLoading = false; // ✅ prevents double calls

// ✅ ✅ SAFE FETCH (NO DOUBLE CALLS)
async function loadIpos() {
  if (isLoading) return; // ✅ BLOCK repeated calls
  isLoading = true;

  const container = document.getElementById("ipo-data");
  if (!container) return;

  container.innerHTML = "⏳ Loading LIVE IPO data...";

  const endpoint = ENDPOINTS[currentStatus];

  try {
    const res = await fetch(API_BASE + endpoint, {
      method: "GET",
      headers: {
        "X-RapidAPI-Key": RAPID_API_KEY,
        "X-RapidAPI-Host": RAPID_API_HOST
      }
    });

    const rawText = await res.text();
    console.log("✅ STATUS:", res.status);
    console.log("✅ RAW RESPONSE:", rawText);

    if (!res.ok) {
      container.innerHTML = `
        <p style="color:red;">
          ❌ API ERROR (${res.status})<br>
          ${rawText}
        </p>
      `;
      isLoading = false;
      return;
    }

    const data = JSON.parse(rawText);
    renderIpos(Array.isArray(data) ? data : []);

  } catch (err) {
    container.innerHTML = `
      <p style="color:red;">
        ❌ NETWORK ERROR<br>
        ${err.message}
      </p>
    `;
  } finally {
    isLoading = false; // ✅ ALWAYS RESET
  }
}

// ✅ ✅ CLEAN RENDER (NO DUPLICATES POSSIBLE)
function renderIpos(ipos) {
  const container = document.getElementById("ipo-data");
  if (!container) return;

  container.innerHTML = ""; // ✅ HARD CLEAR BEFORE RENDER

  if (!ipos.length) {
    container.innerHTML = "<p>⚠️ No IPOs found.</p>";
    return;
  }

  // ✅ EXTRA DUPLICATE FILTER (by symbol + name)
  const uniqueMap = new Map();
  ipos.forEach(ip => {
    const key = `${ip.symbol || ""}_${ip.name || ""}`;
    if (!uniqueMap.has(key)) uniqueMap.set(key, ip);
  });

  const uniqueIpos = [...uniqueMap.values()];

  let html = "";

  uniqueIpos.forEach((ipo) => {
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
          ${
            logo
              ? `<img src="${logo}" width="50" height="50" style="border-radius:8px;">`
              : ""
          }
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

// ✅ ✅ SINGLE TAB CLICK HANDLER (NO MULTIPLE BINDINGS)
document.addEventListener("click", (e) => {
  if (!e.target.classList.contains("tab-btn")) return;

  document.querySelectorAll(".tab-btn").forEach(btn =>
    btn.classList.remove("active")
  );
  e.target.classList.add("active");

  const newStatus = e.target.dataset.status;

  if (newStatus !== currentStatus) {   // ✅ ONLY LOAD IF CHANGED
    currentStatus = newStatus;
    loadIpos();
  }
});

// ✅ ✅ SINGLE PAGE LOAD CALL (NO EXTRA CALLS)
document.addEventListener("DOMContentLoaded", () => {
  loadIpos();
});
