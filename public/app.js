const form = document.getElementById("goal-form");
const goalsContainer = document.getElementById("goals");
const message = document.getElementById("message");
const reloadButton = document.getElementById("reload-button");
const summaryDateInput = document.getElementById("summary-date");
const dailySummaryContainer = document.getElementById("daily-summary");
const dayClosureContainer = document.getElementById("day-closure");
const summaryWeekInput = document.getElementById("summary-week");
const weeklySummaryContainer = document.getElementById("weekly-summary");
const historyContainer = document.getElementById("history");
const historyReloadButton = document.getElementById("history-reload-button");
const pilotStartDateInput = document.getElementById("pilot-start-date");
const pilotEndDateInput = document.getElementById("pilot-end-date");
const pilotSummaryContainer = document.getElementById("pilot-summary");
const pilotReviewForm = document.getElementById("pilot-review-form");
const pilotStructureRating = document.getElementById("pilot-structure-rating");
const pilotTraceabilityRating = document.getElementById("pilot-traceability-rating");
const pilotOverallRating = document.getElementById("pilot-overall-rating");
const pilotConclusion = document.getElementById("pilot-conclusion");
const pilotReviewMessage = document.getElementById("pilot-review-message");
const pilotReviewSaved = document.getElementById("pilot-review-saved");
const pilotFinalizationHint = document.getElementById("pilot-finalization-hint");
const pilotReviewSubmit = document.getElementById("pilot-review-submit");
const appPages = [...document.querySelectorAll("[data-page]")];
const navLinks = [...document.querySelectorAll("[data-nav-page]")];

let currentPilotSummary = null;
let currentPilotPeriod = "";
let pilotReviewFinalized = false;
let pilotLoading = false;
let pilotSaving = false;
let goalSaving = false;
let goalCreationAllowed = false;
const pendingMutations = new Set();
const latestRequests = new Map();

function beginRequest(channel, context, getContext) {
  const token = Symbol(channel);
  latestRequests.set(channel, token);
  return () => latestRequests.get(channel) === token && context === getContext();
}

function pilotPeriodKey() {
  return `${pilotStartDateInput.value}/${pilotEndDateInput.value}`;
}

function updateGoalSaveButton() {
  saveGoalButton.disabled = goalSaving || !goalCreationAllowed;
}

function syncGoalDeadline() {
  const deadline = form.elements.terminated;
  deadline.min = goalDateInput.value ? `${goalDateInput.value}T00:00` : "";
  deadline.value = goalDateInput.value ? `${goalDateInput.value}T${deadline.value.slice(11, 16) || "16:30"}` : "";
}

function lockGoalForm() {
  const controls = [...form.querySelectorAll("input, select, textarea, button")].filter(control => !control.disabled);
  controls.forEach(control => { control.disabled = true; });
  return () => { controls.forEach(control => { control.disabled = false; }); updateGoalSaveButton(); };
}

const DEFAULT_APP_PAGE = "heute";

function getRequestedPage() {
  const requested = window.location.hash.replace(/^#/, "");
  return appPages.some((page) => page.dataset.page === requested) ? requested : DEFAULT_APP_PAGE;
}

function showAppPage(pageName, { updateHash = false } = {}) {
  const resolvedPage = appPages.some((page) => page.dataset.page === pageName) ? pageName : DEFAULT_APP_PAGE;

  appPages.forEach((page) => {
    page.hidden = page.dataset.page !== resolvedPage;
  });

  navLinks.forEach((link) => {
    const active = link.dataset.navPage === resolvedPage;
    link.classList.toggle("is-active", active);
    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  if (updateHash && window.location.hash !== `#${resolvedPage}`) {
    window.history.pushState(null, "", `#${resolvedPage}`);
  }

  document.title = `SMART Daily · ${resolvedPage.charAt(0).toUpperCase()}${resolvedPage.slice(1)}`;
}

const PILOT_PERIOD_STORAGE_KEY = "smart-daily.pilot-period.v1";
const PILOT_START_QUERY_KEY = "pilotStart";
const PILOT_END_QUERY_KEY = "pilotEnd";

function isValidDateInputValue(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isValidPilotPeriod(startDate, endDate) {
  return isValidDateInputValue(startDate) && isValidDateInputValue(endDate) && startDate <= endDate;
}

function readPilotPeriodFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const startDate = params.get(PILOT_START_QUERY_KEY);
    const endDate = params.get(PILOT_END_QUERY_KEY);
    return isValidPilotPeriod(startDate, endDate) ? { startDate, endDate } : null;
  } catch {
    return null;
  }
}

function readStoredPilotPeriod() {
  const urlPeriod = readPilotPeriodFromUrl();
  if (urlPeriod) return urlPeriod;

  try {
    const raw = localStorage.getItem(PILOT_PERIOD_STORAGE_KEY);
    if (!raw) return null;

    const stored = JSON.parse(raw);
    const startDate = stored?.startDate;
    const endDate = stored?.endDate;

    if (!isValidPilotPeriod(startDate, endDate)) {
      localStorage.removeItem(PILOT_PERIOD_STORAGE_KEY);
      return null;
    }

    return { startDate, endDate };
  } catch {
    return null;
  }
}

function savePilotPeriod() {
  const startDate = pilotStartDateInput.value;
  const endDate = pilotEndDateInput.value;

  if (!isValidPilotPeriod(startDate, endDate)) return false;

  try {
    localStorage.setItem(PILOT_PERIOD_STORAGE_KEY, JSON.stringify({ startDate, endDate }));
  } catch {
    // URL state below still preserves the period across a normal reload.
  }

  try {
    const url = new URL(window.location.href);
    url.searchParams.set(PILOT_START_QUERY_KEY, startDate);
    url.searchParams.set(PILOT_END_QUERY_KEY, endDate);
    window.history.replaceState(null, "", url);
  } catch {
    // The summary itself remains usable even if URL state cannot be updated.
  }

  return true;
}
const fieldErrorElements = form.querySelectorAll("[data-field-error]");
const acceptanceTestsEditor = document.getElementById("acceptance-tests-editor");
const addAcceptanceTestButton = document.getElementById("add-acceptance-test");
const acceptanceTestsError = document.getElementById("acceptance-tests-error");
const goalLimitStatus = document.getElementById("goal-limit-status");
const saveGoalButton = document.getElementById("save-goal-button");
const goalDateInput = document.getElementById("date");
const goalTypeInput = document.getElementById("goal-type");
const acceptanceTestsLabel = document.getElementById("acceptance-tests-label");
const acceptanceTestsHelp = document.getElementById("acceptance-tests-help");
const DAILY_GOAL_LIMIT = 3;

const goalFieldLabels = {
  goalType: "Art des Ziels",
  date: "Datum",
  title: "Aufgabe / Ziel",
  specific: "S - Spezifisch",
  measurable: "M - Messbar",
  attractive: "A - Attraktiv",
  realistic: "R - Realistisch",
  terminated: "T - Terminiert"
};

function clearValidationErrors() {
  fieldErrorElements.forEach((element) => {
    const field = element.dataset.fieldError;
    const input = form.elements[field];

    element.textContent = "";
    element.hidden = true;
    input?.classList.remove("input-error");
    input?.removeAttribute("aria-invalid");
  });
}

function setFieldError(field, text) {
  const input = form.elements[field];
  const errorElement = form.querySelector(`[data-field-error="${field}"]`);

  if (!input || !errorElement) {
    return;
  }

  errorElement.textContent = text;
  errorElement.hidden = false;
  input.classList.add("input-error");
  input.setAttribute("aria-invalid", "true");
}

function validateGoalForm() {
  clearValidationErrors();
  const fieldErrors = {};

  Object.entries(goalFieldLabels).forEach(([field, label]) => {
    const input = form.elements[field];
    const value = typeof input?.value === "string" ? input.value.trim() : "";

    if (!value) {
      fieldErrors[field] = `${label} ist erforderlich.`;
    }
  });

  if (form.elements.date.value && form.elements.terminated.value && form.elements.terminated.value.slice(0, 10) < form.elements.date.value) {
    fieldErrors.terminated = "Die Deadline darf nicht vor dem Zieldatum liegen.";
  }
  Object.entries(fieldErrors).forEach(([field, text]) => setFieldError(field, text));
  return Object.keys(fieldErrors).length === 0;
}

function applyServerFieldErrors(fieldErrors = {}) {
  clearValidationErrors();
  Object.entries(fieldErrors).forEach(([field, text]) => setFieldError(field, text));
}

function renumberAcceptanceTestEditors() {
  [...acceptanceTestsEditor.querySelectorAll(".acceptance-test-editor")].forEach((row, index) => {
    const title = row.querySelector("[data-acceptance-test-title]");
    if (title) title.textContent = `${index + 1}. Acceptance Test`;
  });
}

function addAcceptanceTestEditor(values = {}) {
  const row = document.createElement("div");
  row.className = "acceptance-test-editor";
  row.innerHTML = `
    <div class="acceptance-test-editor-heading">
      <strong data-acceptance-test-title>Acceptance Test</strong>
      <button type="button" class="text-button" data-remove-acceptance-test>Entfernen</button>
    </div>
    <div class="grid three-columns">
      <label><span>Ausgangszustand</span><textarea data-acceptance-field="initialState" rows="3"></textarea></label>
      <label><span>Aktion</span><textarea data-acceptance-field="action" rows="3"></textarea></label>
      <label><span>Erwartetes Ergebnis</span><textarea data-acceptance-field="expectedResult" rows="3"></textarea></label>
    </div>
  `;
  row.querySelector('[data-acceptance-field="initialState"]').value = values.initialState || "";
  row.querySelector('[data-acceptance-field="action"]').value = values.action || "";
  row.querySelector('[data-acceptance-field="expectedResult"]').value = values.expectedResult || "";
  row.querySelector("[data-remove-acceptance-test]").addEventListener("click", () => {
    row.remove();
    renumberAcceptanceTestEditors();
  });
  acceptanceTestsEditor.appendChild(row);
  initializeMarkdownEditors(row);
  renumberAcceptanceTestEditors();
  if (!Object.keys(values).length) row.querySelector("textarea")?.focus();
}

function updateAcceptanceRequirementUi() {
  const isSoftwareGoal = goalTypeInput?.value === "software";
  if (acceptanceTestsLabel) {
    acceptanceTestsLabel.textContent = isSoftwareGoal ? "Acceptance Tests (Pflicht für Softwareziele)" : "Acceptance Tests (optional)";
  }
  if (acceptanceTestsHelp) {
    acceptanceTestsHelp.textContent = isSoftwareGoal
      ? "Vor der Umsetzung mindestens einen Test definieren: Ausgangszustand → Aktion → erwartetes Ergebnis."
      : "Optional definieren: Ausgangszustand → Aktion → erwartetes Ergebnis.";
  }
}

function collectAcceptanceTests() {
  acceptanceTestsError.hidden = true;
  const tests = [...acceptanceTestsEditor.querySelectorAll(".acceptance-test-editor")].map((row) => ({
    initialState: row.querySelector('[data-acceptance-field="initialState"]').value.trim(),
    action: row.querySelector('[data-acceptance-field="action"]').value.trim(),
    expectedResult: row.querySelector('[data-acceptance-field="expectedResult"]').value.trim()
  }));

  if (tests.some((test) => !test.initialState || !test.action || !test.expectedResult)) {
    acceptanceTestsError.textContent = "Jeder Acceptance Test benötigt Ausgangszustand, Aktion und erwartetes Ergebnis.";
    acceptanceTestsError.hidden = false;
    return null;
  }

  return tests;
}

function renderAcceptanceTests(goal, mode = "display") {
  const tests = Array.isArray(goal.acceptanceTests) ? goal.acceptanceTests : [];
  if (!tests.length) return "";

  return `
    <section class="acceptance-tests-block">
      <h4>Acceptance Tests</h4>
      <div class="acceptance-test-list">
        ${tests.map((test, index) => `
          <article class="acceptance-test-item">
            <div class="acceptance-test-title">
              <strong>${index + 1}. Acceptance Test</strong>
              ${mode === "history" && test.result ? `<span class="test-result test-result-${escapeHtml(test.result)}">${test.result === "passed" ? "Bestanden" : "Nicht bestanden"}</span>` : ""}
            </div>
            <div class="acceptance-field-display"><strong>Ausgangszustand:</strong><div class="markdown-content">${SmartMarkdown.render(test.initialState)}</div></div>
            <div class="acceptance-field-display"><strong>Aktion:</strong><div class="markdown-content">${SmartMarkdown.render(test.action)}</div></div>
            <div class="acceptance-field-display"><strong>Erwartetes Ergebnis:</strong><div class="markdown-content">${SmartMarkdown.render(test.expectedResult)}</div></div>
          </article>
        `).join("")}
      </div>
    </section>
  `;
}

const goalTypeLabels = {
  general: "Allgemeines Tagesziel",
  software: "Softwareziel"
};

function renderGoalType(goal) {
  if (!goal.goalType || !goalTypeLabels[goal.goalType]) return "";
  return `<span class="goal-type-badge goal-type-${escapeHtml(goal.goalType)}">${escapeHtml(goalTypeLabels[goal.goalType])}</span>`;
}

const statusLabels = {
  planned: "Geplant",
  completed: "Erreicht",
  partially_completed: "Teilweise erreicht",
  not_completed: "Nicht erreicht"
};

const planningQualityLabels = {
  good: "Gut",
  partly: "Teilweise passend",
  poor: "Schlecht"
};

const weekdayLabels = [
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag",
  "Sonntag"
];

function getLocalDateValue(date = new Date()) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function getIsoWeekValue(dateValue) {
  const date = new Date(`${dateValue}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue) || dateValue.startsWith("0000") ||
      Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dateValue) return "";

  const day = date.getUTCDay() || 7;
  const thursday = new Date(date);
  thursday.setUTCDate(date.getUTCDate() + 4 - day);
  const year = thursday.getUTCFullYear();
  const monday = new Date(thursday);
  monday.setUTCDate(thursday.getUTCDate() - 3);
  const sunday = new Date(thursday);
  sunday.setUTCDate(thursday.getUTCDate() + 3);
  if (year < 1 || year > 9999 || monday.getUTCFullYear() < 1 || sunday.getUTCFullYear() > 9999) return "";
  const yearValue = String(year).padStart(4, "0");
  const yearStart = new Date(`${yearValue}-01-01T00:00:00Z`);
  const week = Math.ceil((((thursday - yearStart) / 86400000) + 1) / 7);

  return `${yearValue}-W${String(week).padStart(2, "0")}`;
}

function setDefaultDateValues() {
  const today = getLocalDateValue();

  document.getElementById("date").value = today;

  if (!summaryDateInput.value) {
    summaryDateInput.value = today;
  }

  if (!summaryWeekInput.value) {
    summaryWeekInput.value = getIsoWeekValue(today);
  }

  const storedPilotPeriod = readStoredPilotPeriod();

  if (storedPilotPeriod) {
    pilotStartDateInput.value = storedPilotPeriod.startDate;
    pilotEndDateInput.value = storedPilotPeriod.endDate;
  } else {
    if (!pilotEndDateInput.value) {
      pilotEndDateInput.value = today;
    }

    if (!pilotStartDateInput.value) {
      const pilotStart = new Date(`${today}T12:00:00Z`);
      pilotStart.setUTCDate(pilotStart.getUTCDate() - 13);
      pilotStartDateInput.value = pilotStart.toISOString().slice(0, 10);
    }
  }

  form.elements.terminated.value = `${today}T16:30`;
  syncGoalDeadline();
}

function showMessage(text, type = "success") {
  message.textContent = text;
  message.className = `message ${type}`;
  message.setAttribute("role", type === "error" ? "alert" : "status");
  message.hidden = false;
}

function hideMessage() {
  message.hidden = true;
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, options);
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(payload.error || "Request failed.");
    error.fieldErrors = payload.fieldErrors || {};
    error.status = response.status;
    throw error;
  }

  return payload;
}

async function loadGoals() {
  const date = summaryDateInput.value;
  const isCurrent = beginRequest("goals", date, () => summaryDateInput.value);
  if (!date) {
    goalsContainer.innerHTML = '<p class="empty">Bitte einen Tag auswählen.</p>';
    return;
  }
  goalsContainer.innerHTML = '<p class="empty">Ziele werden geladen...</p>';

  try {
    const { goals } = await apiRequest(`/api/goals?date=${encodeURIComponent(date)}`);
    if (isCurrent()) renderGoals(goals, date);
  } catch (error) {
    if (isCurrent()) goalsContainer.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

async function loadDailySummary() {
  const date = summaryDateInput.value;
  const isCurrent = beginRequest("daily", date, () => summaryDateInput.value);

  if (!date) {
    dailySummaryContainer.innerHTML = '<p class="empty">Bitte einen Tag auswählen.</p>';
    return;
  }

  dailySummaryContainer.innerHTML = '<p class="empty">Tagesauswertung wird geladen...</p>';

  try {
    const { summary } = await apiRequest(`/api/daily-summary?date=${encodeURIComponent(date)}`);
    if (isCurrent()) renderDailySummary(summary);
  } catch (error) {
    if (isCurrent()) dailySummaryContainer.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

async function loadDayClosure() {
  const date = summaryDateInput.value;
  const isCurrent = beginRequest("closure", date, () => summaryDateInput.value);

  if (!date) {
    dayClosureContainer.innerHTML = '<p class="empty">Bitte einen Tag auswählen.</p>';
    return;
  }

  dayClosureContainer.innerHTML = '<p class="empty">Tagesabschluss wird geladen...</p>';

  try {
    const { dayClosure } = await apiRequest(`/api/day-closure?date=${encodeURIComponent(date)}`);
    if (isCurrent()) renderDayClosure(dayClosure);
  } catch (error) {
    if (isCurrent()) dayClosureContainer.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

async function closeDay(date, button) {
  const key = `day:${date}`;
  if (pendingMutations.has(key) || button.disabled) return;
  pendingMutations.add(key);
  button.disabled = true;
  hideMessage();

  try {
    await apiRequest("/api/day-closure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date })
    });

    showMessage("Arbeitstag wurde abgeschlossen.");
    await refreshData();
  } catch (error) {
    showMessage(error.message, "error");
    button.disabled = false;
  } finally {
    pendingMutations.delete(key);
  }
}

function renderDayClosure(dayClosure) {
  const metrics = `<p class="closure-count"><strong>${dayClosure.total - dayClosure.planned} / ${dayClosure.total}</strong> Ziele bewertet</p>`;

  if (dayClosure.isClosed) {
    dayClosureContainer.innerHTML = `
      <div class="day-closure-state day-closure-closed">
        <div>
          <p class="summary-label">${escapeHtml(formatDate(dayClosure.date))}</p>
          <strong>Tag abgeschlossen</strong>
          <p>Abgeschlossen am ${escapeHtml(formatDateTime(dayClosure.closedAt))}</p>
        </div>
        <span class="status-badge status-completed">Abgeschlossen</span>
      </div>
      ${metrics}
      <p class="locked-note">Dieser Tagesabschluss ist gespeichert und kann nicht erneut angelegt werden.</p>
    `;
    return;
  }

  let note = "Alle Ziele sind bewertet. Der Arbeitstag kann abgeschlossen werden.";
  let noteClass = "day-closure-ready";
  if (dayClosure.total === 0) {
    note = "Für diesen Tag sind keine Ziele vorhanden. Ein leerer Tag kann nicht abgeschlossen werden.";
    noteClass = "day-closure-blocked";
  } else if (dayClosure.planned > 0) {
    note = `${dayClosure.planned} Ziel(e) sind noch geplant. Bewerte alle Ziele vor dem Tagesabschluss.`;
    noteClass = "day-closure-blocked";
  }

  dayClosureContainer.innerHTML = `
    <div class="day-closure-state ${noteClass}">
      <div>
        <p class="summary-label">${escapeHtml(formatDate(dayClosure.date))}</p>
        <strong>${dayClosure.canClose ? "Bereit zum Tagesabschluss" : "Tagesabschluss noch nicht möglich"}</strong>
        <p>${escapeHtml(note)}</p>
      </div>
    </div>
    ${metrics}
    <button type="button" data-close-day ${dayClosure.canClose ? "" : "disabled"}>Arbeitstag abschliessen</button>
  `;

  const button = dayClosureContainer.querySelector("[data-close-day]");
  if (button && dayClosure.canClose) {
    button.addEventListener("click", () => {
      if (window.confirm("Arbeitstag endgültig abschliessen? Dieser Abschluss kann nicht rückgängig gemacht werden.")) closeDay(dayClosure.date, button);
    });
  }
}

async function loadWeeklySummary() {
  const week = summaryWeekInput.value;
  const isCurrent = beginRequest("weekly", week, () => summaryWeekInput.value);

  if (!week) {
    weeklySummaryContainer.innerHTML = '<p class="empty">Bitte eine Kalenderwoche auswählen.</p>';
    return;
  }

  weeklySummaryContainer.innerHTML = '<p class="empty">Wochenauswertung wird geladen...</p>';

  try {
    const { summary } = await apiRequest(`/api/weekly-summary?week=${encodeURIComponent(week)}`);
    if (isCurrent()) renderWeeklySummary(summary);
  } catch (error) {
    if (isCurrent()) weeklySummaryContainer.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

async function loadPilotSummary() {
  const startDate = pilotStartDateInput.value;
  const endDate = pilotEndDateInput.value;
  const period = pilotPeriodKey();
  const isCurrent = beginRequest("pilot", period, pilotPeriodKey);
  currentPilotSummary = null;
  pilotLoading = true;
  const samePeriod = currentPilotPeriod === period;
  if (!samePeriod) clearPilotReview();
  setPilotReviewLocked(true);
  updatePilotFinalizationHint();

  if (!isValidPilotPeriod(startDate, endDate)) {
    pilotSummaryContainer.innerHTML = '<p class="empty">Bitte einen gültigen Pilotzeitraum auswählen.</p>';
    pilotLoading = false;
    clearPilotReview();
    return;
  }

  pilotSummaryContainer.innerHTML = '<p class="empty">Pilot-Auswertung wird geladen...</p>';
  try {
    const [{ summary }, { review }] = await Promise.all([
      apiRequest(`/api/pilot-summary?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`),
      apiRequest(`/api/pilot-review?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`)
    ]);
    if (!isCurrent()) return;
    currentPilotSummary = summary;
    currentPilotPeriod = period;
    pilotLoading = false;
    renderPilotSummary(summary);
    if (!pilotSaving) {
      if (samePeriod && !review && !pilotReviewFinalized) {
        setPilotReviewLocked(false);
        updatePilotFinalizationHint();
      } else renderPilotReview(review);
    }
  } catch (error) {
    if (!isCurrent()) return;
    currentPilotSummary = null;
    pilotLoading = false;
    pilotSummaryContainer.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
    clearPilotReview();
  }
}

function pilotFinalizationBlocker() {
  if (pilotLoading) return "Pilot-Auswertung wird geladen.";
  if (!currentPilotSummary || currentPilotPeriod !== pilotPeriodKey()) return "Keine aktuelle Pilot-Auswertung verfügbar.";
  if (!currentPilotSummary?.standardTwoWeekPilot) return "Für den finalen Pilotabschluss bitte einen zusammenhängenden Zeitraum von genau 14 Kalendertagen auswählen.";
  if (currentPilotSummary.endDate > getLocalDateValue()) return "Ein Pilot kann nicht vor seinem Enddatum abgeschlossen werden.";
  if (!currentPilotSummary.completedTotal) return "Ein Pilot benötigt mindestens ein bewertetes Ziel für den finalen Abschluss.";
  if (currentPilotSummary.planned > 0) return "Alle geplanten Pilotziele müssen vor dem finalen Abschluss bewertet werden.";
  return "";
}

function setPilotReviewLocked(locked) {
  locked = locked || pilotSaving || pilotLoading || !currentPilotSummary || currentPilotPeriod !== pilotPeriodKey();
  pilotStructureRating.disabled = locked;
  pilotTraceabilityRating.disabled = locked;
  pilotOverallRating.disabled = locked;
  pilotConclusion.disabled = locked;
  pilotReviewSubmit.disabled = locked || Boolean(pilotFinalizationBlocker());
}

function updatePilotFinalizationHint(review = null) {
  if (review?.finalizedAt) {
    pilotFinalizationHint.textContent = "Pilot abgeschlossen. Die Schlussbewertung bleibt unverändert nachvollziehbar.";
    return;
  }

  pilotFinalizationHint.textContent = pilotFinalizationBlocker() || "Standard-Pilot erkannt: 14 Kalendertage. Die Schlussbewertung kann jetzt gespeichert werden.";
}

function clearPilotReview() {
  pilotReviewFinalized = false;
  pilotStructureRating.value = "";
  pilotTraceabilityRating.value = "";
  pilotOverallRating.value = "";
  pilotConclusion.value = "";
  pilotReviewSaved.hidden = true;
  pilotReviewMessage.hidden = true;
  setPilotReviewLocked(false);
  updatePilotFinalizationHint();
}

function renderPilotReview(review) {
  pilotReviewFinalized = Boolean(review?.finalizedAt);
  pilotReviewMessage.hidden = true;

  if (!review) {
    pilotStructureRating.value = "";
    pilotTraceabilityRating.value = "";
    pilotOverallRating.value = "";
    pilotConclusion.value = "";
    pilotReviewSaved.hidden = true;
    setPilotReviewLocked(false);
    updatePilotFinalizationHint();
    return;
  }

  pilotStructureRating.value = review.structureRating || "";
  pilotTraceabilityRating.value = review.traceabilityRating || "";
  pilotOverallRating.value = review.overallRating || "";
  pilotConclusion.value = review.reflection ?? review.conclusion ?? "";

  if (review.finalizedAt) {
    pilotReviewSaved.textContent = `Abgeschlossen: ${formatDateTime(review.finalizedAt)}`;
    setPilotReviewLocked(true);
  } else {
    pilotReviewSaved.textContent = `Gespeichert: ${formatDateTime(review.updatedAt)}`;
    setPilotReviewLocked(false);
  }

  updatePilotFinalizationHint(review);
  pilotReviewSaved.hidden = false;
}

async function savePilotReview(event) {
  event.preventDefault();
  if (pilotSaving || pilotReviewFinalized) return;
  pilotReviewMessage.hidden = true;
  pilotReviewSaved.hidden = true;

  const startDate = pilotStartDateInput.value;
  const endDate = pilotEndDateInput.value;

  if (!startDate || !endDate) {
    pilotReviewMessage.textContent = "Bitte zuerst einen gültigen Pilotzeitraum auswählen.";
    pilotReviewMessage.className = "message error";
    pilotReviewMessage.hidden = false;
    return;
  }

  const blocker = pilotFinalizationBlocker();
  if (blocker) {
    pilotReviewMessage.textContent = blocker;
    pilotReviewMessage.className = "message error";
    pilotReviewMessage.hidden = false;
    return;
  }

  const payload = { startDate, endDate, structureRating: pilotStructureRating.value,
    traceabilityRating: pilotTraceabilityRating.value, overallRating: pilotOverallRating.value,
    reflection: pilotConclusion.value.trim() };
  pilotSaving = true;
  pilotStartDateInput.disabled = true;
  pilotEndDateInput.disabled = true;
  setPilotReviewLocked(true);
  try {
    const { review } = await apiRequest("/api/pilot-review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (pilotPeriodKey() !== `${startDate}/${endDate}`) return;
    // Invalidate any review read that began before this commit.
    latestRequests.delete("pilot");
    pilotLoading = false;
    if (!currentPilotSummary) await loadPilotSummary();
    renderPilotReview(review);
    pilotReviewMessage.textContent = "Pilot wurde abgeschlossen und gespeichert.";
    pilotReviewMessage.className = "message success";
    pilotReviewMessage.hidden = false;
  } catch (error) {
    pilotReviewMessage.textContent = error.message;
    pilotReviewMessage.className = "message error";
    pilotReviewMessage.hidden = false;
  } finally {
    pilotSaving = false;
    pilotStartDateInput.disabled = false;
    pilotEndDateInput.disabled = false;
    setPilotReviewLocked(pilotReviewFinalized);
  }
}

async function loadHistory() {
  const isCurrent = beginRequest("history", "", () => "");
  historyContainer.innerHTML = '<p class="empty">Historie wird geladen...</p>';

  try {
    const { history } = await apiRequest("/api/history");
    if (isCurrent()) renderHistory(history);
  } catch (error) {
    if (isCurrent()) historyContainer.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

async function refreshData() {
  await Promise.all([loadGoals(), loadDailySummary(), loadDayClosure(), loadWeeklySummary(), loadPilotSummary(), loadHistory(), updateGoalLimitStatus()]);
}

async function updateGoalLimitStatus() {
  const date = goalDateInput.value;
  const isCurrent = beginRequest("goal-limit", date, () => goalDateInput.value);
  goalCreationAllowed = false;
  updateGoalSaveButton();
  goalLimitStatus.classList.remove("goal-limit-reached");

  if (!date) {
    goalLimitStatus.innerHTML = `<strong>0 / ${DAILY_GOAL_LIMIT} Ziele</strong><span>Bitte zuerst einen Arbeitstag auswählen.</span>`;
    return;
  }

  goalLimitStatus.textContent = "Ziel-Limit wird geprüft...";
  try {
    const [{ goals }, { dayClosure }] = await Promise.all([
      apiRequest(`/api/goals?date=${encodeURIComponent(date)}`),
      apiRequest(`/api/day-closure?date=${encodeURIComponent(date)}`)
    ]);
    if (!isCurrent()) return;
    const count = goals.length;
    const isLimitReached = count >= DAILY_GOAL_LIMIT;
    const displayCount = Math.min(count, DAILY_GOAL_LIMIT);
    const overflowNote = count > DAILY_GOAL_LIMIT
      ? ` Historische Daten enthalten ${count} Ziele und bleiben unverändert sichtbar.`
      : "";

    goalLimitStatus.classList.toggle("goal-limit-reached", isLimitReached || dayClosure.isClosed);
    goalLimitStatus.innerHTML = `
      <strong>${displayCount} / ${DAILY_GOAL_LIMIT} Ziele${count > DAILY_GOAL_LIMIT ? ` (${count} vorhanden)` : ""}</strong>
      <span>${dayClosure.isClosed ? "Dieser Arbeitstag ist abgeschlossen. Es können keine weiteren Ziele angelegt werden." : isLimitReached
        ? `Tageslimit erreicht. Es können keine weiteren Ziele für diesen Tag angelegt werden.${overflowNote}`
        : `Für diesen Arbeitstag können noch ${DAILY_GOAL_LIMIT - count} Ziel(e) angelegt werden.`}
      </span>
    `;
    goalCreationAllowed = !isLimitReached && !dayClosure.isClosed;
    updateGoalSaveButton();
  } catch (error) {
    if (!isCurrent()) return;
    goalLimitStatus.classList.remove("goal-limit-reached");
    goalLimitStatus.innerHTML = `<strong>Ziel-Limit nicht verfügbar</strong><span>${escapeHtml(error.message)}</span>`;
    updateGoalSaveButton();
  }
}

async function createGoal(event) {
  event.preventDefault();
  if (goalSaving || !goalCreationAllowed) return;
  hideMessage();

  if (!validateGoalForm()) {
    showMessage("Bitte korrigiere die markierten Pflichtfelder.", "error");
    return;
  }

  const acceptanceTests = collectAcceptanceTests();
  if (acceptanceTests === null) {
    showMessage("Bitte Acceptance Tests vollständig ausfüllen.", "error");
    return;
  }

  const formData = new FormData(form);
  const goalType = formData.get("goalType").trim();
  if (goalType === "software" && acceptanceTests.length === 0) {
    acceptanceTestsError.textContent = "Für Softwareziele muss vor der Umsetzung mindestens ein vollständiger Acceptance Test definiert werden.";
    acceptanceTestsError.hidden = false;
    showMessage("Softwareziele benötigen mindestens einen Acceptance Test.", "error");
    return;
  }

  const payload = {
    goalType,
    date: formData.get("date").trim(),
    title: formData.get("title").trim(),
    specific: formData.get("specific").trim(),
    measurable: formData.get("measurable").trim(),
    attractive: formData.get("attractive").trim(),
    realistic: formData.get("realistic").trim(),
    terminated: formData.get("terminated").trim(),
    acceptanceTests
  };

  const selectedDay = summaryDateInput.value;
  const selectedWeek = summaryWeekInput.value;
  goalSaving = true;
  const unlock = lockGoalForm();
  updateGoalSaveButton();
  try {
    await apiRequest("/api/goals", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (summaryDateInput.value === selectedDay) summaryDateInput.value = payload.date;
    if (summaryWeekInput.value === selectedWeek) summaryWeekInput.value = getIsoWeekValue(payload.date);
    form.reset();
    form.querySelectorAll(".markdown-preview").forEach((preview) => { preview.hidden = true; preview.innerHTML = ""; });
    form.querySelectorAll(".markdown-preview-toggle").forEach((button) => { button.textContent = "Vorschau"; button.setAttribute("aria-pressed", "false"); });
    acceptanceTestsEditor.innerHTML = "";
    updateAcceptanceRequirementUi();
    clearValidationErrors();
    goalDateInput.value = payload.date;
    form.elements.terminated.value = `${payload.date}T16:30`;
    syncGoalDeadline();
    showMessage("Tagesziel wurde gespeichert.");
    await refreshData();
  } catch (error) {
    if (error.fieldErrors && Object.keys(error.fieldErrors).length > 0) {
      applyServerFieldErrors(error.fieldErrors);
    }
    showMessage(error.message, "error");
    if (error.status === 409) await updateGoalLimitStatus();
  } finally {
    goalSaving = false;
    unlock();
  }
}

async function completeGoal(goalId, status, reflection, testResults, controls, goalDate) {
  const key = `goal:${goalId}`;
  if (pendingMutations.has(key)) return;
  pendingMutations.add(key);
  controls.forEach((control) => {
    control.disabled = true;
  });
  hideMessage();

  try {
    await apiRequest(`/api/goals/${encodeURIComponent(goalId)}/complete`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ status, reflection, testResults })
    });

    showMessage("Tagesziel wurde abgeschlossen.");
    await refreshData();
  } catch (error) {
    showMessage(error.message, "error");
    controls.forEach((control) => {
      control.disabled = false;
    });
  } finally {
    pendingMutations.delete(key);
  }
}

function renderDailySummary(summary) {
  const noCompletedGoals = summary.completedTotal === 0;
  const rateText = noCompletedGoals ? "–" : `${summary.completionRate} %`;

  dailySummaryContainer.innerHTML = `
    <div class="summary-overview">
      <div>
        <p class="summary-label">Tagesquote · ${escapeHtml(formatDate(summary.date))}</p>
        <strong class="summary-rate">${escapeHtml(rateText)}</strong>
        <p class="summary-caption">${noCompletedGoals ? "Noch keine bewerteten Ziele" : `${summary.completedTotal} von ${summary.total} Zielen bewertet`}</p>
      </div>
      <div class="summary-progress" role="progressbar" aria-label="Tagesquote" aria-valuemin="0" aria-valuemax="100" ${noCompletedGoals ? 'aria-valuetext="Noch keine bewerteten Ziele"' : `aria-valuenow="${Math.max(0, Math.min(100, summary.completionRate))}"`}>
        <div class="summary-progress-bar" style="width: ${Math.max(0, Math.min(100, summary.completionRate))}%"></div>
      </div>
    </div>

    <div class="summary-grid">
      ${renderSummaryMetric("Ziele", summary.total)}
      ${renderSummaryMetric("Geplant", summary.planned)}
      ${renderSummaryMetric("Erreicht", summary.completed)}
      ${renderSummaryMetric("Teilweise erreicht", summary.partiallyCompleted)}
      ${renderSummaryMetric("Nicht erreicht", summary.notCompleted)}
    </div>

    <p class="summary-rule">Quote: Erreicht = 100 %, Teilweise erreicht = 50 %, Nicht erreicht = 0 %. Geplante Ziele werden nicht eingerechnet.</p>
  `;
}

function renderPilotWeekComparison(week, label) {
  const rateText = week.completedTotal === 0 ? "Keine abgeschlossenen Ziele" : `${week.achievementRate} %`;
  return `
    <article class="pilot-week-card">
      <div class="pilot-week-heading">
        <div>
          <p class="summary-label">${escapeHtml(label)}</p>
          <strong>${escapeHtml(formatDate(week.startDate))} - ${escapeHtml(formatDate(week.endDate))}</strong>
        </div>
        <strong class="pilot-week-rate">${escapeHtml(rateText)}</strong>
      </div>
      <div class="pilot-week-metrics">
        ${renderSummaryMetric("Ziele", week.total)}
        ${renderSummaryMetric("Erreicht", week.completed)}
        ${renderSummaryMetric("Teilweise", week.partiallyCompleted)}
        ${renderSummaryMetric("Nicht erreicht", week.notCompleted)}
        ${renderSummaryMetric("Geplant", week.planned)}
        ${renderSummaryMetric("Nutzungsquote", `${week.usageRate} %`)}
      </div>
    </article>
  `;
}

function renderPilotSummary(summary) {
  const noCompletedGoals = summary.completedTotal === 0;
  const rateText = noCompletedGoals ? "Noch keine abgeschlossenen Ziele" : `${summary.achievementRate} %`;
  const periodLabel = summary.standardTwoWeekPilot
    ? "Standard-Pilot: 14 Kalendertage"
    : `${summary.durationDays} Kalendertage - für den finalen Abschluss sind genau 14 erforderlich`;

  pilotSummaryContainer.innerHTML = `
    <div class="summary-overview">
      <div>
        <p class="summary-label">${escapeHtml(formatDate(summary.startDate))} - ${escapeHtml(formatDate(summary.endDate))}</p>
        <strong class="summary-rate">${escapeHtml(rateText)}</strong>
        <p class="summary-caption">Erreichungsquote</p>
      </div>
      <div class="summary-progress" aria-label="Erreichungsquote ${escapeHtml(String(summary.achievementRate))} Prozent">
        <div class="summary-progress-bar" style="width: ${Math.max(0, Math.min(100, summary.achievementRate))}%"></div>
      </div>
    </div>

    <div class="pilot-grid">
      ${renderSummaryMetric("Ziele gesamt", summary.total)}
      ${renderSummaryMetric("Erreicht", summary.completed)}
      ${renderSummaryMetric("Teilweise erreicht", summary.partiallyCompleted)}
      ${renderSummaryMetric("Nicht erreicht", summary.notCompleted)}
      ${renderSummaryMetric("Geplant", summary.planned)}
      ${renderSummaryMetric("Genutzte Tage", summary.usedDays)}
      ${renderSummaryMetric("Vorgesehene Arbeitstage", summary.plannedWorkdays)}
      ${renderSummaryMetric("Genutzte Arbeitstage", summary.usedWorkdays)}
      ${renderSummaryMetric("Nutzungsquote", `${summary.usageRate} %`)}
    </div>

    <div class="pilot-period-status ${summary.standardTwoWeekPilot ? "is-standard" : ""}">
      <strong>${escapeHtml(periodLabel)}</strong>
      <span>Der Wochenvergleich und der finale Abschluss beziehen sich auf zwei aufeinanderfolgende 7-Tage-Blöcke.</span>
    </div>

    ${summary.weekComparison ? `
      <div class="pilot-week-comparison">
        <p class="summary-label">Zwei-Wochen-Vergleich</p>
        ${renderPilotWeekComparison(summary.weekComparison.week1, "Woche 1")}
        ${renderPilotWeekComparison(summary.weekComparison.week2, "Woche 2")}
      </div>
    ` : `
      <p class="summary-rule">Der Zwei-Wochen-Vergleich wird angezeigt, sobald der gewählte Pilotzeitraum genau 14 Kalendertage umfasst.</p>
    `}

    <div class="pilot-quality-section">
      <p class="summary-label">Planungsqualität abgeschlossener Ziele</p>
      <div class="pilot-grid">
        ${renderSummaryMetric("Bewertet", summary.planningQuality.ratedTotal)}
        ${renderSummaryMetric("Gut", summary.planningQuality.good)}
        ${renderSummaryMetric("Teilweise passend", summary.planningQuality.partly)}
        ${renderSummaryMetric("Schlecht", summary.planningQuality.poor)}
        ${renderSummaryMetric("Nicht bewertet", summary.planningQuality.notRated)}
      </div>
    </div>

    <p class="summary-rule">Erreichungsquote: vollständig erreichte Ziele / alle abgeschlossenen Ziele × 100. Nutzungsquote: genutzte Arbeitstage / vorgesehene Arbeitstage (Montag bis Freitag) × 100. Planungsqualität berücksichtigt nur abgeschlossene Ziele im ausgewählten Pilot-Zeitraum; geplante Ziele werden nicht eingerechnet.</p>
  `;
}

function renderWeeklySummary(summary) {
  const noCompletedGoals = summary.completedTotal === 0;
  const rateText = noCompletedGoals ? "Noch keine abgeschlossenen Ziele" : `${summary.completionRate} %`;

  weeklySummaryContainer.innerHTML = `
    <div class="summary-overview">
      <div>
        <p class="summary-label">${escapeHtml(formatDate(summary.startDate))} - ${escapeHtml(formatDate(summary.endDate))}</p>
        <strong class="summary-rate">${escapeHtml(rateText)}</strong>
        <p class="summary-caption">Wochenquote</p>
      </div>
      <div class="summary-progress" aria-label="Wochenquote ${escapeHtml(String(summary.completionRate))} Prozent">
        <div class="summary-progress-bar" style="width: ${Math.max(0, Math.min(100, summary.completionRate))}%"></div>
      </div>
    </div>

    <div class="summary-grid">
      ${renderSummaryMetric("Ziele", summary.total)}
      ${renderSummaryMetric("Geplant", summary.planned)}
      ${renderSummaryMetric("Erreicht", summary.completed)}
      ${renderSummaryMetric("Teilweise erreicht", summary.partiallyCompleted)}
      ${renderSummaryMetric("Nicht erreicht", summary.notCompleted)}
    </div>

    <div class="week-days">
      ${summary.days.map((day, index) => renderWeekDay(day, weekdayLabels[index])).join("")}
    </div>

    <p class="summary-rule">Wochenquote: Erreicht = 100 %, Teilweise erreicht = 50 %, Nicht erreicht = 0 %. Geplante Ziele werden nicht eingerechnet. Die Quote wird über alle abgeschlossenen Ziele der Woche berechnet.</p>
  `;
}

function renderWeekDay(day, weekday) {
  const rateText = day.completedTotal === 0 ? "-" : `${day.completionRate} %`;

  return `
    <article class="week-day">
      <div class="week-day-heading">
        <div>
          <strong>${escapeHtml(weekday)}</strong>
          <span>${escapeHtml(formatDate(day.date))}</span>
        </div>
        <strong>${escapeHtml(rateText)}</strong>
      </div>
      <div class="week-day-metrics">
        <span>Ziele <strong>${escapeHtml(String(day.total))}</strong></span>
        <span>Geplant <strong>${escapeHtml(String(day.planned))}</strong></span>
        <span>Erreicht <strong>${escapeHtml(String(day.completed))}</strong></span>
        <span>Teilweise <strong>${escapeHtml(String(day.partiallyCompleted))}</strong></span>
        <span>Nicht erreicht <strong>${escapeHtml(String(day.notCompleted))}</strong></span>
      </div>
    </article>
  `;
}

function renderSummaryMetric(label, value) {
  return `
    <div class="summary-metric">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(String(value))}</strong>
    </div>
  `;
}

function renderHistory(history) {
  if (!history.groups.length) {
    historyContainer.innerHTML = '<p class="empty">Noch keine abgeschlossenen SMART-Ziele vorhanden.</p>';
    return;
  }

  historyContainer.innerHTML = history.groups.map((group) => `
    <section class="history-day">
      <div class="history-day-heading">
        <div>
          <p class="eyebrow">${escapeHtml(formatDate(group.date))}</p>
          <h3>${escapeHtml(String(group.goals.length))} ${group.goals.length === 1 ? "Ziel" : "Ziele"}</h3>
        </div>
      </div>

      <div class="history-goals">
        ${group.goals.map(renderHistoryGoal).join("")}
      </div>
    </section>
  `).join("");
}

function renderHistoryGoal(goal) {
  const reflection = goal.reflection
    ? `<div class="history-detail"><strong>Reflexion</strong><div class="markdown-content">${SmartMarkdown.render(goal.reflection)}</div></div>`
    : "";
  const completedAt = goal.completedAt
    ? `<div class="history-detail"><strong>Abgeschlossen</strong><p>${escapeHtml(formatDateTime(goal.completedAt))}</p></div>`
    : "";
  const planningQuality = goal.planningQuality
    ? `<div class="history-detail"><strong>Planungsqualität</strong><p>${escapeHtml(planningQualityLabels[goal.planningQuality] || goal.planningQuality)}</p></div>`
    : "";
  const planningQualityReason = goal.planningQualityReason
    ? `<div class="history-detail"><strong>Begründung Planungsqualität</strong><div class="markdown-content">${SmartMarkdown.render(goal.planningQualityReason)}</div></div>`
    : "";

  return `
    <article class="history-card history-card-compact">
      <details class="history-disclosure">
        <summary class="history-summary">
          <div class="history-summary-main">
            <p class="goal-date">${escapeHtml(formatDate(goal.date))}</p>
            <h3>${escapeHtml(goal.title)}</h3>
          </div>
          <div class="history-summary-meta">
            ${renderGoalType(goal)}
            ${goal.planningQuality ? `<span class="history-quality">Planung: ${escapeHtml(planningQualityLabels[goal.planningQuality] || goal.planningQuality)}</span>` : ""}
            <span class="status-badge status-${escapeHtml(goal.status)}">
              ${escapeHtml(statusLabels[goal.status] || goal.status)}
            </span>
            <span class="history-toggle-label" aria-hidden="true">Details</span>
          </div>
        </summary>

        <div class="history-details">
          <dl class="smart-fields">
            ${renderField("S", "Spezifisch", goal.specific)}
            ${renderField("M", "Messbar", goal.measurable)}
            ${renderField("A", "Attraktiv", goal.attractive)}
            ${renderField("R", "Realistisch", goal.realistic)}
            ${renderField("T", "Terminiert", formatDateTime(goal.terminated))}
          </dl>

          ${renderAcceptanceTests(goal, "history")}

          <div class="history-result">
            ${reflection}
            ${planningQuality}
            ${planningQualityReason}
            ${completedAt}
            <p class="locked-note">Historischer Eintrag - nur lesbar.</p>
          </div>
        </div>
      </details>
    </article>
  `;
}

function renderGoals(goals, date) {
  if (!goals.length) {
    goalsContainer.innerHTML = `<p class="empty">Keine Tagesziele für ${escapeHtml(formatDate(date))} vorhanden.</p>`;
    return;
  }

  const sortedGoals = [...goals].sort((a, b) => {
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  goalsContainer.innerHTML = sortedGoals.map((goal) => `
    <article class="goal-card goal-card-disclosure">
      <details class="goal-disclosure">
      <summary class="goal-card-header goal-card-summary">
        <span class="goal-summary-main">
          <strong class="goal-summary-title">${escapeHtml(goal.title)}</strong>
          ${renderGoalType(goal)}
          <span class="goal-date">Frist: ${escapeHtml(formatDateTime(goal.terminated))}</span>
        </span>

        <span class="status-badge status-${escapeHtml(goal.status)}">
          ${escapeHtml(statusLabels[goal.status] || goal.status)}
        </span>
      </summary>
      <div class="goal-card-body">
      <dl class="smart-fields">
        ${renderField("S", "Spezifisch", goal.specific)}
        ${renderField("M", "Messbar", goal.measurable)}
        ${renderField("A", "Attraktiv", goal.attractive)}
        ${renderField("R", "Realistisch", goal.realistic)}
        ${renderField("T", "Terminiert", formatDateTime(goal.terminated))}
      </dl>

      ${renderAcceptanceTests(goal, goal.status === "planned" ? "display" : "history")}

      ${goal.status === "planned" ? renderCompletionControls(goal) : renderCompletionResult(goal)}
      </div>
      </details>
    </article>
  `).join("");

  initializeMarkdownEditors(goalsContainer);
  bindCompletionControls();
  bindPlanningQualityControls();
}

function renderCompletionControls(goal) {
  return `
    <section class="completion-panel" data-completion-panel="${escapeHtml(goal.id)}" data-goal-date="${escapeHtml(goal.date)}">
      <h4>Tagesziel abschliessen</h4>

      ${Array.isArray(goal.acceptanceTests) && goal.acceptanceTests.length ? `
        <div class="acceptance-results" data-acceptance-results>
          <p class="summary-rule">Bewerte alle Acceptance Tests vor dem Abschluss.</p>
          ${goal.acceptanceTests.map((test, index) => `
            <label class="acceptance-result-row">
              <span>${index + 1}. Acceptance Test</span>
              <select data-test-result="${escapeHtml(test.id)}">
                <option value="">Bitte auswählen</option>
                <option value="passed">Bestanden</option>
                <option value="failed">Nicht bestanden</option>
              </select>
            </label>
          `).join("")}
        </div>
      ` : ""}

      <label>
        <span>Ergebnis</span>
        <select data-completion-status="${escapeHtml(goal.id)}">
          <option value="">Bitte auswählen</option>
          <option value="completed">Erreicht</option>
          <option value="partially_completed">Teilweise erreicht</option>
          <option value="not_completed">Nicht erreicht</option>
        </select>
      </label>

      <label class="reflection-field" data-reflection-field="${escapeHtml(goal.id)}" hidden>
        <span>Kurze Reflexion / Grund für Abweichung</span>
        <textarea data-reflection="${escapeHtml(goal.id)}" rows="3"></textarea>
      </label>

      <button type="button" data-complete-goal="${escapeHtml(goal.id)}" disabled>
        Ziel abschliessen
      </button>
    </section>
  `;
}

function renderCompletionResult(goal) {
  const reflection = goal.reflection
    ? `
      <div class="completion-detail">
        <strong>Reflexion</strong>
        <div class="markdown-content">${SmartMarkdown.render(goal.reflection)}</div>
      </div>
    `
    : "";

  const completedAt = goal.completedAt
    ? `
      <div class="completion-detail">
        <strong>Abgeschlossen</strong>
        <p>${escapeHtml(formatDateTime(goal.completedAt))}</p>
      </div>
    `
    : "";

  const planningQuality = goal.planningQuality
    ? `
      <div class="completion-detail">
        <strong>Planungsqualität</strong>
        <p>${escapeHtml(planningQualityLabels[goal.planningQuality] || goal.planningQuality)}</p>
      </div>
      ${goal.planningQualityReason ? `<div class="completion-detail"><strong>Begründung</strong><div class="markdown-content">${SmartMarkdown.render(goal.planningQualityReason)}</div></div>` : ""}
      ${goal.planningQualityRatedAt ? `<div class="completion-detail"><strong>Bewertet</strong><p>${escapeHtml(formatDateTime(goal.planningQualityRatedAt))}</p></div>` : ""}
    `
    : `
      <section class="planning-quality-panel" data-planning-quality-panel="${escapeHtml(goal.id)}" data-goal-date="${escapeHtml(goal.date)}">
        <h4>Planungsqualität bewerten</h4>
        <p class="summary-rule">War das Ziel im Nachhinein realistisch und ausreichend spezifisch geplant?</p>
        <label>
          <span>Planungsqualität</span>
          <select data-planning-quality="${escapeHtml(goal.id)}">
            <option value="">Bitte auswählen</option>
            <option value="good">Gut</option>
            <option value="partly">Teilweise passend</option>
            <option value="poor">Schlecht</option>
          </select>
        </label>
        <label>
          <span>Optionale Begründung</span>
          <textarea data-planning-quality-reason="${escapeHtml(goal.id)}" rows="3"></textarea>
        </label>
        <button type="button" data-save-planning-quality="${escapeHtml(goal.id)}" disabled>Bewertung speichern</button>
      </section>
    `;

  return `
    <section class="completion-result">
      <p class="locked-note">Dieses Ziel ist abgeschlossen und kann nicht mehr verändert werden.</p>
      ${reflection}
      ${completedAt}
      ${planningQuality}
    </section>
  `;
}

function bindCompletionControls() {
  goalsContainer.querySelectorAll("[data-completion-panel]").forEach((panel) => {
    const goalId = panel.dataset.completionPanel;
    const goalDate = panel.dataset.goalDate;
    const statusSelect = panel.querySelector(`[data-completion-status="${goalId}"]`);
    const reflectionField = panel.querySelector(`[data-reflection-field="${goalId}"]`);
    const reflectionInput = panel.querySelector(`[data-reflection="${goalId}"]`);
    const completeButton = panel.querySelector(`[data-complete-goal="${goalId}"]`);
    const testResultSelects = [...panel.querySelectorAll("[data-test-result]")];

    statusSelect.addEventListener("change", () => {
      const needsReflection = statusSelect.value === "partially_completed" || statusSelect.value === "not_completed";
      reflectionField.hidden = !needsReflection;
      completeButton.disabled = statusSelect.value === "";

      if (!needsReflection) {
        reflectionInput.value = "";
      }
    });

    completeButton.addEventListener("click", () => {
      const status = statusSelect.value;

      if (!status) {
        return;
      }

      const testResults = testResultSelects.map((select) => ({ id: select.dataset.testResult, result: select.value }));
      if (testResults.some((item) => !item.result)) {
        showMessage("Bitte alle Acceptance Tests bewerten.", "error");
        return;
      }

      if (!window.confirm("Ziel endgültig abschliessen? Das Ergebnis kann danach nicht mehr verändert werden.")) return;
      completeGoal(
        goalId,
        status,
        reflectionInput.value.trim(),
        testResults,
        [statusSelect, reflectionInput, completeButton, ...testResultSelects],
        goalDate
      );
    });
  });
}

function bindPlanningQualityControls() {
  goalsContainer.querySelectorAll("[data-planning-quality-panel]").forEach((panel) => {
    const goalId = panel.dataset.planningQualityPanel;
    const goalDate = panel.dataset.goalDate;
    const qualitySelect = panel.querySelector(`[data-planning-quality="${goalId}"]`);
    const reasonInput = panel.querySelector(`[data-planning-quality-reason="${goalId}"]`);
    const saveButton = panel.querySelector(`[data-save-planning-quality="${goalId}"]`);

    qualitySelect.addEventListener("change", () => {
      saveButton.disabled = qualitySelect.value === "";
    });

    saveButton.addEventListener("click", async () => {
      const planningQuality = qualitySelect.value;
      const key = `goal:${goalId}`;
      if (!planningQuality || pendingMutations.has(key)) return;
      pendingMutations.add(key);

      qualitySelect.disabled = true;
      reasonInput.disabled = true;
      saveButton.disabled = true;
      hideMessage();

      try {
        await apiRequest(`/api/goals/${encodeURIComponent(goalId)}/planning-quality`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            planningQuality,
            planningQualityReason: reasonInput.value.trim()
          })
        });

        showMessage("Planungsqualität wurde gespeichert.");
        await refreshData();
      } catch (error) {
        showMessage(error.message, "error");
        qualitySelect.disabled = false;
        reasonInput.disabled = false;
        saveButton.disabled = qualitySelect.value === "";
      } finally {
        pendingMutations.delete(key);
      }
    });
  });
}

function renderField(letter, label, value) {
  return `
    <div class="smart-field">
      <dt><strong>${letter}</strong> - ${label}</dt>
      <dd class="markdown-content">${SmartMarkdown.render(value)}</dd>
    </div>
  `;
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("de-CH", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(date);
}

function formatDateTime(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("de-CH", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// Non-destructive Markdown preview: the original textarea remains the source of truth.
function initializeMarkdownEditors(container) {
  container.querySelectorAll("textarea:not([data-markdown-ready])").forEach((textarea) => {
    textarea.dataset.markdownReady = "true";
    const toolbar = document.createElement("div");
    toolbar.className = "markdown-toolbar";
    const hint = document.createElement("span");
    hint.className = "markdown-hint";
    hint.textContent = "Markdown: **fett**, *kursiv*, - Liste";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "markdown-preview-toggle";
    button.textContent = "Vorschau";
    button.setAttribute("aria-pressed", "false");
    const preview = document.createElement("div");
    preview.className = "markdown-preview markdown-content";
    preview.hidden = true;
    preview.setAttribute("aria-live", "polite");
    toolbar.append(hint, button);
    textarea.insertAdjacentElement("afterend", toolbar);
    toolbar.insertAdjacentElement("afterend", preview);
    button.addEventListener("click", () => {
      const show = preview.hidden;
      preview.hidden = !show;
      button.textContent = show ? "Vorschau schliessen" : "Vorschau";
      button.setAttribute("aria-pressed", String(show));
      if (show) preview.innerHTML = SmartMarkdown.render(textarea.value) || '<p class="markdown-empty">Noch kein Text eingegeben.</p>';
    });
    textarea.addEventListener("input", () => {
      if (!preview.hidden) preview.innerHTML = SmartMarkdown.render(textarea.value) || '<p class="markdown-empty">Noch kein Text eingegeben.</p>';
    });
  });
}

initializeMarkdownEditors(form);
initializeMarkdownEditors(pilotReviewForm);
const goalComposer = document.getElementById("goal-composer");
let composerHasDraft = false;
form.addEventListener("reset", () => { composerHasDraft = false; });
form.addEventListener("input", () => { composerHasDraft = true; });
form.addEventListener("change", () => { composerHasDraft = true; });
form.addEventListener("click", (event) => {
  if (event.target.closest("#add-acceptance-test, [data-remove-acceptance-test]")) composerHasDraft = true;
});
function syncFreshComposer() {
  if (composerHasDraft || goalSaving || !summaryDateInput.value || goalDateInput.value === summaryDateInput.value) return;
  goalDateInput.value = summaryDateInput.value;
  syncGoalDeadline();
  updateGoalLimitStatus();
}
goalComposer.addEventListener("toggle", () => {
  if (goalComposer.open) syncFreshComposer();
});
document.querySelector(".skip-link").addEventListener("click", (event) => {
  event.preventDefault();
  document.getElementById("main-content").focus();
});
addAcceptanceTestButton.addEventListener("click", () => addAcceptanceTestEditor());
goalDateInput.addEventListener("input", () => { syncGoalDeadline(); updateGoalLimitStatus(); });
goalDateInput.addEventListener("change", () => { syncGoalDeadline(); updateGoalLimitStatus(); });
form.addEventListener("submit", createGoal);
form.addEventListener("input", (event) => {
  const field = event.target?.name;
  if (!field || !goalFieldLabels[field]) return;

  const value = event.target.value.trim();
  if (value) {
    const errorElement = form.querySelector(`[data-field-error="${field}"]`);
    errorElement.textContent = "";
    errorElement.hidden = true;
    event.target.classList.remove("input-error");
    event.target.removeAttribute("aria-invalid");
  }
});
reloadButton.addEventListener("click", refreshData);
summaryDateInput.addEventListener("change", async () => {
  syncFreshComposer();
  await Promise.all([loadDailySummary(), loadGoals(), loadDayClosure()]);
});
summaryWeekInput.addEventListener("change", loadWeeklySummary);
async function handlePilotPeriodChange() {
  savePilotPeriod();
  await loadPilotSummary();
}

function invalidatePilotPeriod() {
  if (currentPilotPeriod !== pilotPeriodKey()) {
    currentPilotSummary = null;
    clearPilotReview();
  }
  savePilotPeriod();
}
pilotStartDateInput.addEventListener("input", invalidatePilotPeriod);
pilotEndDateInput.addEventListener("input", invalidatePilotPeriod);
pilotStartDateInput.addEventListener("change", handlePilotPeriodChange);
pilotEndDateInput.addEventListener("change", handlePilotPeriodChange);
window.addEventListener("pagehide", savePilotPeriod);
pilotReviewForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (pilotSaving || pilotReviewFinalized) return;
  if (pilotFinalizationBlocker()) { savePilotReview(event); return; }
  if (window.confirm("Pilot endgültig abschliessen? Die Schlussbewertung kann danach nicht mehr verändert werden.")) savePilotReview(event);
});
historyReloadButton.addEventListener("click", loadHistory);

navLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    showAppPage(link.dataset.navPage, { updateHash: true });
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
});
window.addEventListener("hashchange", () => showAppPage(getRequestedPage()));

showAppPage(getRequestedPage());
setDefaultDateValues();
savePilotPeriod();
refreshData();

if (goalTypeInput) {
  goalTypeInput.addEventListener("change", updateAcceptanceRequirementUi);
  updateAcceptanceRequirementUi();
}
