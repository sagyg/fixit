const STRINGS = {
  he: {
    title: "תיקון חכם",
    subtitle: "מדביקים את הודעת הדייר ומקבלים מה לעשות, מי משלם וכמה זה אמור לעלות.",
    otherLang: "English",
    apartment: "דירה",
    message: "הדביקו את הודעת הדייר",
    image: "תמונה (לא חובה, עד 3.7MB)",
    analyze: "ניתוח",
    loading: "מנתח… כ-10 שניות",
    history: "היסטוריה של הדירה",
    noHistory: "אין עדיין תקלות בדירה הזו.",
    doNow: "מה עושים עכשיו",
    tenantMessage: "הודעה לדייר",
    whoPays: "מי משלם",
    whoToCall: "למי להתקשר ומה להגיד",
    price: "מחיר הוגן",
    priceWeekday: "ביקור ביום חול",
    priceAfterHours: "לילה / סוף שבוע, עד",
    priceApprove: "לאשר עד",
    recurring: "תקלה חוזרת",
    unreachable: "אם אתם לא זמינים",
    copy: "העתקה",
    copied: "הועתק",
    errEmpty: "צריך להדביק קודם את הודעת הדייר.",
    errImage: "אפשר לצרף תמונת JPEG, PNG, GIF או WebP עד 3.7MB.",
    errClaude: "לא הצלחנו לנתח את ההודעה כרגע. נסו שוב בעוד דקה.",
    errGeneral: "משהו השתבש. בדקו את החיבור ונסו שוב.",
    examples: ["יורדים מים מהתקרה מהשכן למעלה!!", "התנור לא עובד.", "איבדתי את המפתח."],
    urgency: { emergency: "חירום", today: "לטפל היום", this_week: "לטפל השבוע", can_wait: "יכול לחכות" },
    payer: { landlord: "בעל הדירה", tenant: "הדייר", building_committee: "ועד הבית", neighbor: "השכן", unclear: "לא ברור" },
    category: {
      water_heater: "דוד מים", plumbing: "אינסטלציה", leak_from_neighbor: "נזילה משכן", drain: "סתימה",
      electrical: "חשמל", hvac: "מיזוג", appliance: "מכשיר חשמלי", locks: "מנעולים ומפתחות",
      building: "בניין משותף", mold_moisture: "עובש ורטיבות", other: "אחר",
    },
  },
  en: {
    title: "Fix-It Triage",
    subtitle: "Paste your tenant's message. Get what to do, who pays and what it should cost.",
    otherLang: "עברית",
    apartment: "Apartment",
    message: "Paste your tenant's message",
    image: "Photo (optional, up to 3.7 MB)",
    analyze: "Analyze",
    loading: "Analyzing… ~10 seconds",
    history: "History of this apartment",
    noHistory: "No incidents in this apartment yet.",
    doNow: "Do this now",
    tenantMessage: "Message to tenant",
    whoPays: "Who pays",
    whoToCall: "Who to call and what to say",
    price: "Fair price",
    priceWeekday: "Weekday visit",
    priceAfterHours: "Night / weekend, up to",
    priceApprove: "Approve up to",
    recurring: "Recurring problem",
    unreachable: "If you can't be reached",
    copy: "Copy",
    copied: "Copied",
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

const $ = (id) => document.getElementById(id);
let lang = "he";
let apartments = [];
let incidents = [];
let lastResult = null;
let errorKey = null;
const t = (key) => STRINGS[lang][key];

// Builds an element; text always goes through textContent, never HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const shekels = (n) => `₪${n.toLocaleString("en-US")}`;
const ltr = (text) => el("bdi", { dir: "ltr", textContent: text });

// ---------- rendering ----------

function render() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
  document.title = t("title");
  document.querySelectorAll("[data-t]").forEach((node) => { node.textContent = t(node.dataset.t); });
  $("lang").textContent = t("otherLang");
  $("examples").replaceChildren(...t("examples").map((text) =>
    el("button", { type: "button", className: "secondary", textContent: text, onclick: () => { $("message").value = text; } })));
  renderApartments();
  renderHistory();
  renderResult();
  renderError();
}

function renderApartments() {
  const selected = $("apartment").value;
  $("apartment").replaceChildren(...apartments.map((a) =>
    el("option", { value: a.id, textContent: `${a.name} (${a.incident_count})` })));
  if (selected) $("apartment").value = selected;
}

function renderHistory() {
  const rows = incidents.map((i) => el("li", {},
    el("div", { className: "history-meta" },
      ltr(i.received_at.slice(0, 10).split("-").reverse().join("/")),
      el("span", { textContent: STRINGS[lang].category[i.category] || i.category || "" }),
      i.cost_ils === null ? "—" : ltr(shekels(i.cost_ils))),
    el("p", { dir: "auto", textContent: i.tenant_message })));
  $("history").replaceChildren(...(rows.length ? rows : [el("li", { textContent: t("noHistory") })]));
}

function renderError() {
  $("error").hidden = !errorKey;
  $("error").textContent = errorKey ? t(errorKey) : "";
}

function card(title, ...children) {
  return el("article", { className: "card" }, el("h2", { textContent: title }), ...children);
}

const para = (text, className = "") => el("p", { className, dir: "auto", textContent: text });

function copyButton(text) {
  const button = el("button", { type: "button", className: "secondary", textContent: t("copy") });
  button.onclick = async () => {
    await copyText(text);
    button.textContent = t("copied");
    setTimeout(() => { button.textContent = t("copy"); }, 1500);
  };
  return button;
}

async function copyText(text) {
  if (navigator.clipboard) return navigator.clipboard.writeText(text);
  // Plain http on a phone has no clipboard API.
  const area = el("textarea", { value: text });
  document.body.append(area);
  area.select();
  document.execCommand("copy");
  area.remove();
}

function renderResult() {
  const r = lastResult;
  $("result").hidden = !r;
  if (!r) return;

  const priceRow = (label, value) => el("div", {}, el("dt", { textContent: label }), el("dd", {}, ltr(value)));
  const cards = [
    el("article", { className: `card urgency ${r.urgency}` },
      el("h2", { textContent: STRINGS[lang].urgency[r.urgency] }), para(r.urgency_reason)),
    card(t("doNow"), el("ol", { dir: r.language === "he" ? "rtl" : "ltr" },
      ...r.do_now.map((step) => el("li", { textContent: step })))),
    card(t("tenantMessage"), para(r.tenant_message, "message"), copyButton(r.tenant_message)),
    card(t("whoPays"), el("p", { className: "strong", textContent: STRINGS[lang].payer[r.who_pays] }), para(r.who_pays_reason)),
    card(t("whoToCall"), para(r.professional.trade, "strong"), para(r.professional.brief)),
    card(t("price"), el("dl", {},
      priceRow(t("priceWeekday"), `${shekels(r.price.low_ils)} – ${shekels(r.price.high_ils)}`),
      priceRow(t("priceAfterHours"), shekels(r.price.after_hours_high_ils)),
      priceRow(t("priceApprove"), shekels(r.price.approve_up_to_ils))), para(r.price.note)),
  ];
  if (r.recurrence.is_recurring) {
    const recurring = card(t("recurring"), para(r.recurrence.advice));
    recurring.classList.add("warning");
    cards.push(recurring);
  }
  cards.push(card(t("unreachable"), para(r.if_unreachable, "message"), copyButton(r.if_unreachable)));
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
}

async function analyze(event) {
  event.preventDefault();
  const message = $("message").value.trim();
  const file = $("image").files[0];
  if (!message) return showError("errEmpty");
  if (file && (!IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES)) return showError("errImage");

  showError(null);
  lastResult = null;
  renderResult();
  setBusy(true);
  try {
    const body = { apartment_id: Number($("apartment").value), message, received_at: localIso() };
    if (file) Object.assign(body, { image_base64: await readBase64(file), image_media_type: file.type });
    const data = await getJson("/api/triage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    lastResult = data.result;
    renderResult();
    $("result").scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    showError(error.status === 502 ? "errClaude" : "errGeneral");
    return;
  } finally {
    setBusy(false);
  }
  $("image").value = "";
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

$("form").addEventListener("submit", analyze);
$("lang").addEventListener("click", () => { lang = lang === "he" ? "en" : "he"; render(); });
$("apartment").addEventListener("change", () => {
  lastResult = null;
  renderResult();
  loadHistory().catch(() => showError("errGeneral"));
});

render();
refresh();
