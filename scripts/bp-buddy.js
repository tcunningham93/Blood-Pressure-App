// BP Buddy keeps its data in this browser. This is a simple local prototype.

const STORAGE_KEYS = {
  user: "bpBuddy.user",
  readings: "bpBuddy.records",
  sync: "bpBuddy.sync",
};

const PAGE_NAMES = [
  "home",
  "menu",
  "profile",
  "readings",
  "recommendations",
  "graph",
  "sync",
];

let isUnlocked = false;

// Small helpers keep DOM and saved-data access consistent.
function byId(id) {
  return document.getElementById(id);
}

function readSavedData(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch (error) {
    return fallback;
  }
}

function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getUser() {
  return readSavedData(STORAGE_KEYS.user, null);
}

function getReadings() {
  return readSavedData(STORAGE_KEYS.readings, []);
}

function getSyncSettings() {
  return readSavedData(STORAGE_KEYS.sync, {});
}

// Page navigation and shared header.
function navigate(pageName) {
  if (!PAGE_NAMES.includes(pageName)) pageName = "home";
  if (pageName !== "home" && !isUnlocked) pageName = "home";

  PAGE_NAMES.forEach((name) => {
    byId(name).classList.toggle("active", name === pageName);
  });

  history.replaceState(null, "", `#${pageName}`);
  renderPage(pageName);
  window.scrollTo(0, 0);
  return false;
}

function renderPage(pageName) {
  const user = getUser();
  byId("logoutBtn").classList.toggle("hidden", !isUnlocked);
  byId("headerName").textContent = isUnlocked && user
    ? `${user.firstName || ""} ${user.lastName || ""}`.trim()
    : "";

  const pageRenderers = {
    menu: renderHome,
    profile: loadProfile,
    readings: renderReadings,
    recommendations: renderRecommendations,
    graph: drawGraph,
    sync: loadSyncSettings,
  };

  if (pageRenderers[pageName]) pageRenderers[pageName]();
}

function logout() {
  isUnlocked = false;
  navigate("home");
}

// Password entry.
byId("loginForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const user = getUser();
  const enteredPassword = byId("passcode").value;
  const savedPassword = user?.password || "2345";

  if (enteredPassword !== savedPassword) {
    alert("That password did not match. Please try again.");
    byId("passcode").select();
    return;
  }

  isUnlocked = true;
  byId("passcode").value = "";
  byId("loginHint").classList.add("hidden");
  navigate(user ? "menu" : "profile");
});

document.querySelectorAll("[data-key]").forEach((button) => {
  button.addEventListener("click", () => {
    const passwordField = byId("passcode");
    const key = button.dataset.key;

    if (key === "clear") passwordField.value = "";
    else if (key === "back") passwordField.value = passwordField.value.slice(0, -1);
    else passwordField.value += key;

    passwordField.focus();
  });
});

// Personal details and password.
function loadProfile() {
  const user = getUser() || {};
  byId("firstName").value = user.firstName || "";
  byId("lastName").value = user.lastName || "";
  byId("dob").value = user.dob || "";
  byId("insurance").value = user.insurance || "";
  byId("newPassword").value = "";
  byId("confirmPassword").value = "";
  byId("profileMessage").textContent = "";
}

byId("profileForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const user = getUser() || {};
  const newPassword = byId("newPassword").value;
  const confirmPassword = byId("confirmPassword").value;
  const message = byId("profileMessage");

  if (newPassword && newPassword !== confirmPassword) {
    message.textContent = "Passwords do not match.";
    return;
  }
  if (newPassword && newPassword.length < 4) {
    message.textContent = "Use at least 4 characters.";
    return;
  }

  const updatedUser = {
    ...user,
    firstName: byId("firstName").value.trim(),
    lastName: byId("lastName").value.trim(),
    dob: byId("dob").value,
    insurance: byId("insurance").value.trim(),
    password: newPassword || user.password || "2345",
  };

  saveData(STORAGE_KEYS.user, updatedUser);
  message.textContent = "Saved.";
  byId("headerName").textContent = `${updatedUser.firstName} ${updatedUser.lastName}`.trim();
  setTimeout(() => navigate("menu"), 500);
});

// Reading dates and blood pressure categories.
function formatDate(value, includeTime = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || "";

  const options = includeTime
    ? { dateStyle: "medium", timeStyle: "short" }
    : { dateStyle: "medium" };
  return new Intl.DateTimeFormat(undefined, options).format(date);
}

function getCategory(reading) {
  const systolic = Number(reading.systolic);
  const diastolic = Number(reading.diastolic);

  if (systolic > 180 || diastolic > 120) return "crisis";
  if (systolic >= 140 || diastolic >= 90) return "stage 2";
  if (systolic >= 130 || diastolic >= 80) return "stage 1";
  if (systolic >= 120 && diastolic < 80) return "elevated";
  return "normal";
}

function getNewestReading() {
  return getReadings().sort((a, b) => new Date(b.date) - new Date(a.date))[0];
}

function getCategoryClass(category) {
  if (category === "crisis") return "critical";
  if (category.includes("stage")) return "high";
  return "";
}

// Home page summary.
function renderHome() {
  const user = getUser();
  const latest = getNewestReading();
  byId("greeting").textContent = user?.firstName
    ? `Good to see you, ${user.firstName}.`
    : "Your health, at a glance.";

  if (!latest) {
    byId("latestSummary").innerHTML = `
      <div class="inline">
        <div class="icon" style="margin:0">♥</div>
        <div>
          <h3>No readings yet</h3>
          <p class="muted small" style="margin:0">Add your first reading to start building your history.</p>
        </div>
      </div>
      <button class="btn" style="margin-top:18px" onclick="navigate('readings'); showReadingForm()">
        Add first reading →
      </button>`;
    return;
  }

  const category = getCategory(latest);
  const pulseTile = latest.pulse
    ? `<div class="metric"><div class="label">PULSE</div><div class="stat">${latest.pulse}<small> bpm</small></div></div>`
    : "";

  byId("latestSummary").innerHTML = `
    <div class="inline" style="justify-content:space-between;align-items:flex-start">
      <div>
        <div class="eyebrow">Latest reading · ${formatDate(latest.date, true)}</div>
        <div class="metric-row">
          <div class="metric"><div class="label">SYSTOLIC</div><div class="stat">${latest.systolic}<small> mmHg</small></div></div>
          <div class="metric"><div class="label">DIASTOLIC</div><div class="stat">${latest.diastolic}<small> mmHg</small></div></div>
          ${pulseTile}
        </div>
        <span class="tag ${getCategoryClass(category)}">${category.toUpperCase()}</span>
      </div>
      <button class="btn secondary" onclick="navigate('recommendations')">View guidance →</button>
    </div>`;
}

// Add, list, and delete readings.
function showReadingForm() {
  byId("readingFormWrap").classList.remove("hidden");
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  byId("readingDate").value = now.toISOString().slice(0, 16);
  byId("systolic").focus();
}

function hideReadingForm() {
  byId("readingFormWrap").classList.add("hidden");
  byId("readingForm").reset();
}

byId("readingForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const reading = {
    id: Date.now().toString(),
    date: byId("readingDate").value,
    systolic: Number(byId("systolic").value),
    diastolic: Number(byId("diastolic").value),
    pulse: byId("pulse").value ? Number(byId("pulse").value) : null,
    notes: byId("readingNotes").value.trim(),
  };

  if (reading.diastolic >= reading.systolic) {
    alert("Please check the numbers: diastolic is usually lower than systolic.");
    return;
  }

  const readings = getReadings();
  readings.push(reading);
  saveData(STORAGE_KEYS.readings, readings);
  hideReadingForm();
  renderReadings();
  alert("Reading saved.");
});

function escapeHtml(value) {
  const replacements = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value).replace(/[&<>"']/g, (character) => replacements[character]);
}

function renderReadings() {
  const readings = getReadings().sort((a, b) => new Date(b.date) - new Date(a.date));
  if (!readings.length) {
    byId("readingTable").innerHTML = '<div class="empty">No readings saved yet. Add a reading to begin your history.</div>';
    return;
  }

  const rows = readings.map((reading) => {
    const category = getCategory(reading);
    const noteRow = reading.notes
      ? `<tr><td colspan="5" class="muted small">${escapeHtml(reading.notes)}</td></tr>`
      : "";

    return `
      <tr>
        <td>${formatDate(reading.date, true)}</td>
        <td><strong>${reading.systolic}/${reading.diastolic}</strong> mmHg</td>
        <td>${reading.pulse || "—"}${reading.pulse ? " bpm" : ""}</td>
        <td><span class="tag ${getCategoryClass(category)}">${category}</span></td>
        <td><button class="btn ghost" aria-label="Delete reading" onclick="deleteReading('${reading.id}')">Delete</button></td>
      </tr>${noteRow}`;
  }).join("");

  byId("readingTable").innerHTML = `
    <div class="table-wrap">
      <table>
        <thead><tr><th>Date</th><th>Blood pressure</th><th>Pulse</th><th>Category</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function deleteReading(id) {
  if (!confirm("Delete this reading?")) return;
  const remainingReadings = getReadings().filter((reading) => reading.id !== id);
  saveData(STORAGE_KEYS.readings, remainingReadings);
  renderReadings();
}

// General guidance based on the newest saved reading.
function renderRecommendations() {
  const reading = getNewestReading();
  if (!reading) {
    byId("adviceContent").innerHTML = '<div class="card empty">There is no reading to review yet. Save a blood pressure reading first.</div>';
    return;
  }

  const category = getCategory(reading);
  const advice = {
    crisis: {
      title: "Very high reading",
      text: "Your reading is above 180 systolic and/or 120 diastolic. Wait at least 1 minute and take it again. If it remains this high and you have chest pain, shortness of breath, weakness, numbness, vision changes, back pain, or difficulty speaking, call 911 now. If you have no symptoms, contact your health professional promptly.",
    },
    "stage 2": {
      title: "Stage 2 range",
      text: "This reading is in the stage 2 high blood pressure range. Arrange a conversation with your healthcare professional, especially if readings stay in this range. Follow your existing care plan.",
    },
    "stage 1": {
      title: "Stage 1 range",
      text: "This reading is in the stage 1 high blood pressure range. Track additional readings and discuss the pattern with your healthcare professional.",
    },
    elevated: {
      title: "Elevated range",
      text: "Your systolic number is elevated. Keep tracking readings and discuss your overall pattern at your next care visit.",
    },
    normal: {
      title: "In the normal range",
      text: "This reading is in the normal range. Continue measuring as recommended by your healthcare professional.",
    },
  }[category];

  byId("adviceContent").innerHTML = `
    <div class="card">
      <div class="eyebrow">Latest · ${formatDate(reading.date, true)}</div>
      <div class="metric-row">
        <div class="metric"><div class="label">SYSTOLIC</div><div class="stat">${reading.systolic}<small> mmHg</small></div></div>
        <div class="metric"><div class="label">DIASTOLIC</div><div class="stat">${reading.diastolic}<small> mmHg</small></div></div>
      </div>
      <div class="recommendation ${getCategoryClass(category)}">
        <h3>${advice.title}</h3><p style="margin:0">${advice.text}</p>
      </div>
      <p class="small muted">These categories are a general reference for adults; a clinician can interpret your readings in context.</p>
    </div>`;
}

// Draw the systolic and diastolic history on a canvas.
function drawGraph() {
  const readings = getReadings().sort((a, b) => new Date(a.date) - new Date(b.date));
  const canvas = byId("bpChart");
  const emptyMessage = byId("graphEmpty");
  const chart = canvas.parentElement;

  if (!readings.length) {
    canvas.classList.add("hidden");
    emptyMessage.classList.remove("hidden");
    return;
  }

  canvas.classList.remove("hidden");
  emptyMessage.classList.add("hidden");
  const pixelRatio = window.devicePixelRatio || 1;
  const width = chart.clientWidth;
  const height = 340;
  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;

  const context = canvas.getContext("2d");
  context.scale(pixelRatio, pixelRatio);
  context.clearRect(0, 0, width, height);

  const padding = { left: 48, right: 18, top: 20, bottom: 48 };
  const values = readings.flatMap((reading) => [Number(reading.systolic), Number(reading.diastolic)]);
  const minValue = Math.max(0, Math.floor((Math.min(...values) - 10) / 20) * 20);
  const maxValue = Math.ceil((Math.max(...values) + 10) / 20) * 20;
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const xPosition = (index) => padding.left + (readings.length === 1
    ? plotWidth / 2
    : index * plotWidth / (readings.length - 1));
  const yPosition = (value) => padding.top + plotHeight - (value - minValue) / (maxValue - minValue || 1) * plotHeight;

  drawGraphGrid(context, width, padding, minValue, maxValue, yPosition);
  drawLine(context, readings, (reading) => Number(reading.systolic), "#009dc4", xPosition, yPosition);
  drawLine(context, readings, (reading) => Number(reading.diastolic), "#7e9298", xPosition, yPosition);
  drawGraphDates(context, readings, xPosition, height);
}

function drawGraphGrid(context, width, padding, minValue, maxValue, yPosition) {
  context.font = "12px system-ui";
  context.textAlign = "right";

  for (let value = minValue; value <= maxValue; value += 20) {
    const y = yPosition(value);
    context.strokeStyle = "#e5ede8";
    context.beginPath();
    context.moveTo(padding.left, y);
    context.lineTo(width - padding.right, y);
    context.stroke();
    context.fillStyle = "#718078";
    context.fillText(value, padding.left - 9, y + 4);
  }
}

function drawLine(context, readings, getValue, color, xPosition, yPosition) {
  context.strokeStyle = color;
  context.lineWidth = 2.5;
  context.beginPath();

  readings.forEach((reading, index) => {
    const x = xPosition(index);
    const y = yPosition(getValue(reading));
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.stroke();

  readings.forEach((reading, index) => {
    context.fillStyle = color;
    context.beginPath();
    context.arc(xPosition(index), yPosition(getValue(reading)), 4, 0, Math.PI * 2);
    context.fill();
  });
}

function drawGraphDates(context, readings, xPosition, height) {
  context.fillStyle = "#718078";
  context.textAlign = "center";
  const labelEvery = Math.max(1, Math.ceil(readings.length / 6));

  readings.forEach((reading, index) => {
    if (index % labelEvery === 0 || index === readings.length - 1) {
      const label = formatDate(reading.date).replace(/,.*$/, "");
      context.fillText(label, xPosition(index), height - 15);
    }
  });
}

// Save server details and send records when the user requests a sync.
function loadSyncSettings() {
  const settings = getSyncSettings();
  byId("syncEndpoint").value = settings.endpoint || "";
  byId("syncToken").value = settings.token || "";
  const connected = Boolean(settings.endpoint);

  byId("syncDot").classList.toggle("ok", connected);
  byId("syncStatus").textContent = connected ? "Endpoint saved" : "Not connected";
  byId("syncDetail").textContent = connected
    ? `Ready to send records to ${settings.endpoint}`
    : "No server endpoint has been saved.";
}

byId("syncForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const endpoint = byId("syncEndpoint").value.trim();
  const isSecure = endpoint.startsWith("https://");
  const isLocalDevelopment = endpoint.startsWith("http://localhost");

  if (endpoint && !isSecure && !isLocalDevelopment) {
    alert("For privacy, use a secure HTTPS endpoint. Localhost is allowed for development.");
    return;
  }

  saveData(STORAGE_KEYS.sync, {
    endpoint,
    token: byId("syncToken").value.trim(),
  });
  loadSyncSettings();
});

async function syncNow() {
  const settings = getSyncSettings();
  if (!settings.endpoint) {
    alert("Add and save a server endpoint first.");
    return;
  }

  byId("syncStatus").textContent = "Syncing…";
  try {
    const user = getUser();
    const { password, ...safeProfile } = user || {};
    const response = await fetch(settings.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(settings.token ? { Authorization: `Bearer ${settings.token}` } : {}),
      },
      body: JSON.stringify({
        profile: user ? safeProfile : null,
        readings: getReadings(),
        syncedAt: new Date().toISOString(),
      }),
    });

    if (!response.ok) throw new Error(`Server responded ${response.status}`);
    byId("syncStatus").textContent = "Synced successfully";
    byId("syncDot").classList.add("ok");
    byId("syncDetail").textContent = `Last synced ${new Date().toLocaleString()}`;
  } catch (error) {
    byId("syncStatus").textContent = "Sync failed";
    byId("syncDot").classList.remove("ok");
    byId("syncDetail").textContent = `${error.message} — check the endpoint and server permissions.`;
  }
}

// Start at the requested page when the app opens, and resize the graph with the window.
window.addEventListener("resize", () => {
  if (byId("graph").classList.contains("active")) drawGraph();
});

const requestedPage = window.location.hash.slice(1);
navigate(requestedPage || "home");

