const STRINGS = {
  he: {
    tagline: "מה עושים עם התקלה\u00a0– תוך 10 שניות",
    otherLang: "English",
    apartment: "באיזו דירה?",
    message: "מה השוכר כתב?",
    placeholder: "הדביקו כאן את ההודעה מהשוכר…",
    examplesLabel: "או נסו דוגמה:",
    image: "הוסיפו תמונה – לא חובה",
    removeImage: "הסרה",
    submit: "מה עושים?",
    loading: ["בודק דחיפות…", "בודק מי משלם…", "מחשב מחיר הוגן…"],
    history: "היסטוריית הדירה",
    noHistory: "אין עדיין תקלות בדירה הזו.",
    doNow: "מה עושים עכשיו",
    tenantMessage: "הודעה לשוכר",
    whoPays: "מי משלם",
    whoToCall: "למי להתקשר",
    price: "מחיר הוגן",
    priceWeekday: "ביקור ביום חול",
    priceAfterHours: "לילה / סוף שבוע, עד",
    priceApprove: "לאשר עד",
    recurring: "תקלה חוזרת",
    unreachable: "אם אתם לא זמינים",
    copy: "העתקה",
    copied: "הועתק ✓",
    copyFailed: "ההעתקה לא הצליחה. סמנו את הטקסט והעתיקו ידנית.",
    whatsapp: "שליחה בוואטסאפ",
    newIncident: "תקלה חדשה",
    range: (low, high) => ["מ-", low, " עד ", high],
    errEmpty: "צריך להדביק קודם את ההודעה מהשוכר.",
    errImage: "אפשר לצרף תמונת JPEG, PNG, GIF או WebP עד 3.7MB.",
    errClaude: "לא הצלחנו לנתח את ההודעה כרגע. נסו שוב בעוד דקה.",
    errGeneral: "משהו השתבש. בדקו את החיבור ונסו שוב.",
    examples: ["יורדים מים מהתקרה מהשכן למעלה!!", "התנור לא עובד.", "איבדתי את המפתח."],
    urgency: { emergency: "חירום", today: "לטפל היום", this_week: "לטפל השבוע", can_wait: "יכול לחכות" },
    payer: { landlord: "בעל הדירה", tenant: "השוכר", building_committee: "ועד הבית", neighbor: "השכן", unclear: "לא ברור" },
    category: {
      water_heater: "דוד מים", plumbing: "אינסטלציה", leak_from_neighbor: "נזילה משכן", drain: "סתימה",
      electrical: "חשמל", hvac: "מיזוג", appliance: "מכשיר חשמלי", locks: "מנעולים ומפתחות",
      building: "בניין משותף", mold_moisture: "עובש ורטיבות", other: "אחר",
    },
  },
  en: {
    tagline: "What to do about a repair\u00a0– in 10 seconds",
    otherLang: "עברית",
    apartment: "Which apartment?",
    message: "What did the tenant write?",
    placeholder: "Paste your tenant's message here…",
    examplesLabel: "Or try an example:",
    image: "Add a photo – optional",
    removeImage: "Remove",
    submit: "What should I do?",
    loading: ["Checking urgency…", "Checking who pays…", "Working out a fair price…"],
    history: "Apartment history",
    noHistory: "No incidents in this apartment yet.",
    doNow: "Do this now",
    tenantMessage: "Message to tenant",
    whoPays: "Who pays",
    whoToCall: "Who to call",
    price: "Fair price",
    priceWeekday: "Weekday visit",
    priceAfterHours: "Night / weekend, up to",
    priceApprove: "Approve up to",
    recurring: "Recurring problem",
    unreachable: "If you can't be reached",
    copy: "Copy",
    copied: "Copied ✓",
    copyFailed: "Copying failed. Select the text and copy it manually.",
    whatsapp: "Send on WhatsApp",
    newIncident: "New incident",
    range: (low, high) => [low, " to ", high],
    errEmpty: "Paste the tenant's message first.",
    errImage: "Attach a JPEG, PNG, GIF or WebP image up to 3.7 MB.",
    errClaude: "We couldn't analyze the message right now. Please try again in a minute.",
    errGeneral: "Something went wrong. Check your connection and try again.",
    examples: ["Water is coming through the ceiling from the neighbor upstairs!!", "The oven doesn't work.", "I lost my key."],
    urgency: { emergency: "Emergency", today: "Handle today", this_week: "Handle this week", can_wait: "Can wait" },
    payer: { landlord: "Landlord", tenant: "Tenant", building_committee: "Building committee", neighbor: "Neighbor", unclear: "Unclear" },
    category: {
      water_heater: "Water heater", plumbing: "Plumbing", leak_from_neighbor: "Leak from neighbor", drain: "Drain",
      electrical: "Electrical", hvac: "Air conditioning", appliance: "Appliance", locks: "Locks and keys",
      building: "Shared building", mold_moisture: "Mold and moisture", other: "Other",
    },
  },
};

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const MAX_IMAGE_BYTES = 3.7 * 1024 * 1024;

// Inline icons on a 24px grid, drawn with a 2px stroke.
const ICONS = {
  home: "M3 11 12 3l9 8M5 9.5V21h14V9.5M10 21v-6h4v6",
  chevron: "m6 9 6 6 6-6",
  camera: "M3 8h4l2-3h6l2 3h4v12H3zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  history: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2",
  alert: "M12 3 2 20.5h20zM12 10v4M12 17.2v.1",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  calendar: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
  check: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6",
  steps: "M10 6h11M10 12h11M10 18h11M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17",
  chat: "M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z",
  wallet: "M3 7h18v13H3zM3 7l13-4v4M16 13.5h.1",
  phone: "M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z",
  tag: "M3 3h9l9 9-9 9-9-9zM7.5 7.5h.1",
  repeat: "M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3",
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z",
  copy: "M9 9h12v12H9zM5 15H3V3h12v2",
  plus: "M12 5v14M5 12h14",
  wrench: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-8 8l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 8-8z",
  drop: "M12 3c4 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2-6.5 6-11z",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7z",
  snow: "M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17",
  key: "M7.5 11a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM11 12.5 20.5 3M16 7.5l3 3",
  building: "M5 21V3h14v18M3 21h18M9 7h.1M15 7h.1M9 11h.1M15 11h.1M10 21v-5h4v5",
};
const URGENCY_ICONS = { emergency: "alert", today: "clock", this_week: "calendar", can_wait: "check" };
const TRADE_ICONS = {
  water_heater: "drop", plumbing: "drop", leak_from_neighbor: "drop", drain: "drop", electrical: "bolt",
  hvac: "snow", locks: "key", building: "building",
};

const $ = (id) => document.getElementById(id);
let lang = "he";
let apartments = [];
let incidents = [];
let lastResult = null;
let errorKey = null;
let loadingStep = 0;
let loadingTimer = null;
let thumbUrl = null;
let toastTimer = null;
const t = (key) => STRINGS[lang][key];

// Builds an element; text always goes through textContent, never HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function icon(name, size = 22) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const attributes = {
    viewBox: "0 0 24 24", width: size, height: size, fill: "none", stroke: "currentColor",
    "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true",
  };
  Object.entries(attributes).forEach(([key, value]) => svg.setAttribute(key, value));
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}

const shekels = (n) => `₪${n.toLocaleString("en-US")}`;
const ltr = (text) => el("bdi", { dir: "ltr", textContent: text });

// ---------- rendering ----------

function render() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
  document.title = `FixIt – ${t("tagline")}`;
  document.querySelectorAll("[data-t]").forEach((node) => { node.textContent = t(node.dataset.t); });
  document.querySelectorAll("[data-placeholder]").forEach((node) => { node.placeholder = t(node.dataset.placeholder); });
  $("lang").lang = lang === "he" ? "en" : "he";
  $("lang").textContent = t("otherLang");
  $("examples").replaceChildren(...t("examples").map((text) =>
    el("button", { type: "button", textContent: text, onclick: () => { $("message").value = text; } })));
  renderApartments();
  renderImage();
  renderLoading();
  renderHistory();
  renderResult();
  renderError();
}

function renderApartments() {
  const selected = $("apartment").value;
  $("apartment").replaceChildren(...apartments.map((a) =>
    el("option", { value: a.id, textContent: a.name })));
  if (selected) $("apartment").value = selected;
}

function renderImage() {
  const file = $("image").files[0];
  if (thumbUrl) URL.revokeObjectURL(thumbUrl);
  thumbUrl = file ? URL.createObjectURL(file) : null;
  $("thumb").hidden = !file;
  if (file) $("thumb").src = thumbUrl;
  else $("thumb").removeAttribute("src");
  $("drop").querySelector("[data-icon]").hidden = Boolean(file);
  $("remove-image").hidden = !file;
  $("drop-text").textContent = file ? file.name : t("image");
}

function renderLoading() {
  const lines = t("loading");
  $("loading-text").textContent = lines[loadingStep % lines.length];
}

function renderHistory() {
  $("history-title").textContent = `${t("history")} (${incidents.length})`;
  const rows = incidents.map((i) => el("li", {},
    el("div", { className: "history-meta" },
      ltr(i.received_at.slice(0, 10).split("-").reverse().join("/")),
      el("span", { textContent: STRINGS[lang].category[i.category] || i.category || "" }),
      ...(i.cost_ils === null ? [] : [ltr(shekels(i.cost_ils))])),
    el("p", { dir: "auto", textContent: i.tenant_message })));
  $("history").replaceChildren(...(rows.length ? rows : [el("li", { className: "empty", textContent: t("noHistory") })]));
}

function renderError() {
  $("error").hidden = !errorKey;
  $("error").textContent = errorKey ? t(errorKey) : "";
}

function card(iconName, title, ...children) {
  return el("article", { className: "card" },
    el("h2", { className: "card-title" }, icon(iconName), title), ...children);
}

const para = (text, className = "") => el("p", { className, dir: "auto", textContent: text });

function toast(text) {
  $("toast").textContent = text;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2200);
}

function copyButton(text) {
  const onclick = async () => toast(t(await copyText(text) ? "copied" : "copyFailed"));
  return el("button", { type: "button", className: "secondary", onclick }, icon("copy", 20), t("copy"));
}

function whatsappLink(text) {
  const href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  return el("a", { className: "button primary", href, target: "_blank", rel: "noopener" }, icon("chat", 20), t("whatsapp"));
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Plain http on a phone has no clipboard API.
    const area = el("textarea", { value: text });
    document.body.append(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    return copied;
  }
}

function priceCard(price) {
  const { low_ils: low, high_ils: high, after_hours_high_ils: afterHours, approve_up_to_ils: approve } = price;
  const scale = Math.max(high, afterHours) * 1.06;
  const percent = (n) => `${(n / scale) * 100}%`;
  const parts = [];
  if (scale > 0) {
    const range = el("div", { className: "price-range" });
    range.style.insetInlineStart = percent(low);
    range.style.inlineSize = `max(14px, ${percent(high - low)})`;
    const marker = el("div", { className: "price-marker" });
    marker.style.insetInlineStart = percent(afterHours);
    const bar = el("div", { className: "price-bar" }, range, marker);
    bar.setAttribute("aria-hidden", "true"); // the list below says the same in words
    parts.push(bar);
  }
  return card("tag", t("price"), ...parts,
    el("dl", { className: "price-key" },
      el("div", {}, el("dt", { textContent: t("priceWeekday") }),
        el("dd", {}, ...t("range")(ltr(shekels(low)), ltr(shekels(high))))),
      el("div", { className: "after-hours" }, el("dt", { textContent: t("priceAfterHours") }),
        el("dd", {}, ltr(shekels(afterHours))))),
    el("p", { className: "approve" }, `${t("priceApprove")} `, ltr(shekels(approve))),
    para(price.note, "note"));
}

function renderResult() {
  const r = lastResult;
  $("result").hidden = !r;
  if (!r) return;

  const cards = [
    el("article", { className: `banner ${r.urgency}` }, icon(URGENCY_ICONS[r.urgency], 52),
      el("div", {}, el("h2", { textContent: STRINGS[lang].urgency[r.urgency] }), para(r.urgency_reason))),
    card("steps", t("doNow"), el("ol", { className: "steps", dir: r.language === "he" ? "rtl" : "ltr" },
      ...r.do_now.map((step) => el("li", {}, el("span", { textContent: step }))))),
    card("chat", t("tenantMessage"), para(r.tenant_message, "bubble"),
      el("div", { className: "actions" }, copyButton(r.tenant_message), whatsappLink(r.tenant_message))),
    card("wallet", t("whoPays"),
      el("p", { className: `chip ${r.who_pays}`, textContent: STRINGS[lang].payer[r.who_pays] }), para(r.who_pays_reason)),
    card("phone", t("whoToCall"),
      el("p", { className: "trade" }, icon(TRADE_ICONS[r.category] || "wrench"), el("bdi", { textContent: r.professional.trade })),
      para(r.professional.brief)),
    priceCard(r.price),
  ];
  if (r.recurrence.is_recurring) {
    const recurring = card("repeat", t("recurring"), para(r.recurrence.advice));
    recurring.classList.add("recurring");
    cards.push(recurring);
  }
  cards.push(
    card("moon", t("unreachable"), para(r.if_unreachable, "bubble"),
      el("div", { className: "actions" }, copyButton(r.if_unreachable))),
    el("button", { type: "button", className: "secondary wide", onclick: newIncident }, icon("plus"), t("newIncident")));
  $("result").replaceChildren(...cards);
}

// ---------- data ----------

async function getJson(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw Object.assign(new Error(url), { status: response.status });
  return response.json();
}

async function loadApartments() {
  apartments = await getJson("/api/apartments");
  renderApartments();
}

async function loadHistory() {
  const id = $("apartment").value;
  const rows = await getJson(`/api/apartments/${id}/incidents`);
  if ($("apartment").value !== id) return; // the user already switched apartment
  incidents = rows;
  renderHistory();
}

function showError(key) {
  errorKey = key;
  renderError();
}

function localIso() {
  const now = new Date();
  return new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
}

function readBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function setBusy(busy) {
  $("loading").hidden = !busy;
  $("submit").disabled = busy;
  $("apartment").disabled = busy;
  clearInterval(loadingTimer);
  if (!busy) return;
  loadingStep = 0;
  renderLoading();
  loadingTimer = setInterval(() => { loadingStep += 1; renderLoading(); }, 2000);
}

function scrollBehavior() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

const imageIsValid = (file) => IMAGE_TYPES.includes(file.type) && file.size <= MAX_IMAGE_BYTES;

function imageChanged() {
  const file = $("image").files[0];
  const rejected = Boolean(file) && !imageIsValid(file);
  if (rejected) $("image").value = "";
  if (rejected) showError("errImage");
  else if (errorKey === "errImage") showError(null);
  renderImage();
}

function newIncident() {
  // Keep the apartment: the history below belongs to it.
  $("message").value = "";
  $("image").value = "";
  lastResult = null;
  showError(null);
  renderImage();
  renderResult();
  $("message").focus({ preventScroll: true });
  scrollTo({ top: 0, behavior: scrollBehavior() });
}

async function analyze(event) {
  event.preventDefault();
  const message = $("message").value.trim();
  const file = $("image").files[0];
  if (!message) {
    showError("errEmpty");
    $("message").focus();
    return;
  }

  showError(null);
  lastResult = null;
  renderResult();
  setBusy(true);
  $("loading").scrollIntoView({ behavior: scrollBehavior() });
  try {
    const body = { apartment_id: Number($("apartment").value), message, received_at: localIso() };
    if (file) Object.assign(body, { image_base64: await readBase64(file), image_media_type: file.type });
    const data = await getJson("/api/triage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    lastResult = data.result;
    setBusy(false);
    renderResult();
    // Fade in only new results, not a language switch.
    $("result").classList.add("fresh");
    setTimeout(() => $("result").classList.remove("fresh"), 500);
    $("result").scrollIntoView({ behavior: scrollBehavior() });
  } catch (error) {
    showError(error.status === 502 ? "errClaude" : "errGeneral");
    return;
  } finally {
    setBusy(false);
  }
  await refresh();
}

async function refresh() {
  try {
    await loadApartments();
    await loadHistory();
  } catch {
    showError("errGeneral");
  }
}

$("image").addEventListener("change", imageChanged);
$("remove-image").addEventListener("click", () => { $("image").value = ""; imageChanged(); $("image").focus(); });
$("drop").addEventListener("dragover", (event) => { event.preventDefault(); $("drop").classList.add("over"); });
$("drop").addEventListener("dragleave", () => $("drop").classList.remove("over"));
$("drop").addEventListener("drop", (event) => {
  event.preventDefault();
  $("drop").classList.remove("over");
  if (!event.dataTransfer.files.length) return;
  $("image").files = event.dataTransfer.files;
  imageChanged();
});
$("form").addEventListener("submit", analyze);
$("lang").addEventListener("click", () => { lang = lang === "he" ? "en" : "he"; render(); });
$("apartment").addEventListener("change", () => {
  lastResult = null;
  renderResult();
  loadHistory().catch(() => showError("errGeneral"));
});

document.querySelectorAll("[data-icon]").forEach((node) => node.append(icon(node.dataset.icon)));
render();
refresh();
