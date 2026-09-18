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
  renumberAcceptanceTestEditors();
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
            <p><strong>Ausgangszustand:</strong> ${escapeHtml(test.initialState)}</p>
            <p><strong>Aktion:</strong> ${escapeHtml(test.action)}</p>
            <p><strong>Erwartetes Ergebnis:</strong> ${escapeHtml(test.expectedResult)}</p>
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
  const date = new Date(`${dateValue}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";

  const day = date.getUTCDay() || 7;
  const thursday = new Date(date);
  thursday.setUTCDate(date.getUTCDate() + 4 - day);
  const year = thursday.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const week = Math.ceil((((thursday - yearStart) / 86400000) + 1) / 7);

  return `${year}-W${String(week).padStart(2, "0")}`;
}

function setDefaultDateValues() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  const today = localDate.toISOString().slice(0, 10);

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

  localDate.setHours(16, 30, 0, 0);
  document.getElementById("terminated").value = localDate.toISOString().slice(0, 16);
}

function showMessage(text, type = "success") {
  message.textContent = text;
  message.className = `message ${type}`;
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
    throw error;
  }

  return payload;
}

async function loadGoals() {
  const date = summaryDateInput.value || getLocalDateValue();
  goalsContainer.innerHTML = '<p class="empty">Ziele werden geladen...</p>';

  try {
    const { goals } = await apiRequest(`/api/goals?date=${encodeURIComponent(date)}`);
    renderGoals(goals, date);
  } catch (error) {
    goalsContainer.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

async function loadDailySummary() {
  const date = summaryDateInput.value;

  if (!date) {
    dailySummaryContainer.innerHTML = '<p class="empty">Bitte einen Tag auswählen.</p>';
    return;
  }

  dailySummaryContainer.innerHTML = '<p class="empty">Tagesauswertung wird geladen...</p>';

  try {
    const { summary } = await apiRequest(`/api/daily-summary?date=${encodeURIComponent(date)}`);
    renderDailySummary(summary);
  } catch (error) {
    dailySummaryContainer.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

async function loadDayClosure() {
  const date = summaryDateInput.value;

  if (!date) {
    dayClosureContainer.innerHTML = '<p class="empty">Bitte einen Tag auswählen.</p>';
    return;
  }

  dayClosureContainer.innerHTML = '<p class="empty">Tagesabschluss wird geladen...</p>';

  try {
    const { dayClosure } = await apiRequest(`/api/day-closure?date=${encodeURIComponent(date)}`);
    renderDayClosure(dayClosure);
  } catch (error) {
    dayClosureContainer.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

async function closeDay(date, button) {
  button.disabled = true;
  hideMessage();

  try {
    const { dayClosure } = await apiRequest("/api/day-closure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date })
    });

    showMessage("Arbeitstag wurde abgeschlossen.");
    renderDayClosure(dayClosure);
    await Promise.all([loadGoals(), loadDailySummary(), loadWeeklySummary(), loadHistory(), loadPilotSummary()]);
  } catch (error) {
    showMessage(error.message, "error");
    button.disabled = false;
  }
}

function renderDayClosure(dayClosure) {
  const metrics = `
    <div class="summary-grid">
      ${renderSummaryMetric("Ziele", dayClosure.total)}
      ${renderSummaryMetric("Geplant", dayClosure.planned)}
      ${renderSummaryMetric("Erreicht", dayClosure.completed)}
      ${renderSummaryMetric("Teilweise erreicht", dayClosure.partiallyCompleted)}
      ${renderSummaryMetric("Nicht erreicht", dayClosure.notCompleted)}
    </div>
  `;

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
    button.addEventListener("click", () => closeDay(dayClosure.date, button));
  }
}

async function loadWeeklySummary() {
  const week = summaryWeekInput.value;

  if (!week) {
    weeklySummaryContainer.innerHTML = '<p class="empty">Bitte eine Kalenderwoche auswählen.</p>';
    return;
  }

  weeklySummaryContainer.innerHTML = '<p class="empty">Wochenauswertung wird geladen...</p>';

  try {
    const { summary } = await apiRequest(`/api/weekly-summary?week=${encodeURIComponent(week)}`);
    renderWeeklySummary(summary);
  } catch (error) {
    weeklySummaryContainer.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

async function loadPilotSummary() {
  const startDate = pilotStartDateInput.value;
  const endDate = pilotEndDateInput.value;

  if (!startDate || !endDate) {
    pilotSummaryContainer.innerHTML = '<p class="empty">Bitte Start- und Enddatum auswählen.</p>';
    clearPilotReview();
    return;
  }

  pilotSummaryContainer.innerHTML = '<p class="empty">Pilot-Auswertung wird geladen...</p>';

  try {
    const [{ summary }, { review }] = await Promise.all([
      apiRequest(`/api/pilot-summary?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`),
      apiRequest(`/api/pilot-review?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`)
    ]);
    currentPilotSummary = summary;
    renderPilotSummary(summary);
    renderPilotReview(review);
  } catch (error) {
    pilotSummaryContainer.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
    clearPilotReview();
  }
}

function setPilotReviewLocked(locked) {
  pilotStructureRating.disabled = locked;
  pilotTraceabilityRating.disabled = locked;
  pilotOverallRating.disabled = locked;
  pilotConclusion.disabled = locked;
  pilotReviewSubmit.disabled = locked || !currentPilotSummary?.standardTwoWeekPilot;
}

function updatePilotFinalizationHint(review = null) {
  if (review?.finalizedAt) {
    pilotFinalizationHint.textContent = "Pilot abgeschlossen. Die Schlussbewertung bleibt unverändert nachvollziehbar.";
    return;
  }

  if (!currentPilotSummary?.standardTwoWeekPilot) {
    pilotFinalizationHint.textContent = "Für den finalen Pilotabschluss bitte einen zusammenhängenden Zeitraum von genau 14 Kalendertagen auswählen.";
    return;
  }

  pilotFinalizationHint.textContent = "Standard-Pilot erkannt: 14 Kalendertage. Die Schlussbewertung kann jetzt gespeichert werden.";
}

function clearPilotReview() {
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

  if (!currentPilotSummary?.standardTwoWeekPilot) {
    pilotReviewMessage.textContent = "Der finale Pilotabschluss benötigt einen Zeitraum von genau 14 Kalendertagen.";
    pilotReviewMessage.className = "message error";
    pilotReviewMessage.hidden = false;
    return;
  }

  try {
    const { review } = await apiRequest("/api/pilot-review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        startDate,
        endDate,
        structureRating: pilotStructureRating.value,
        traceabilityRating: pilotTraceabilityRating.value,
        overallRating: pilotOverallRating.value,
        reflection: pilotConclusion.value.trim()
      })
    });

    renderPilotReview(review);
    pilotReviewMessage.textContent = "Pilot wurde abgeschlossen und gespeichert.";
    pilotReviewMessage.className = "message success";
    pilotReviewMessage.hidden = false;
  } catch (error) {
    pilotReviewMessage.textContent = error.message;
    pilotReviewMessage.className = "message error";
    pilotReviewMessage.hidden = false;
  }
}

async function loadHistory() {
  historyContainer.innerHTML = '<p class="empty">Historie wird geladen...</p>';

  try {
    const { history } = await apiRequest("/api/history");
    renderHistory(history);
  } catch (error) {
    historyContainer.innerHTML = `<p class="error-text">${escapeHtml(error.message)}</p>`;
  }
}

async function refreshData() {
  await Promise.all([loadGoals(), loadDailySummary(), loadDayClosure(), loadWeeklySummary(), loadPilotSummary(), loadHistory()]);
}

async function updateGoalLimitStatus() {
  const date = goalDateInput.value;

  if (!date) {
    goalLimitStatus.innerHTML = `<strong>0 / ${DAILY_GOAL_LIMIT} Ziele</strong><span>Bitte zuerst einen Arbeitstag auswählen.</span>`;
    saveGoalButton.disabled = true;
    return;
  }

  try {
    const { goals } = await apiRequest(`/api/goals?date=${encodeURIComponent(date)}`);
    const count = goals.length;
    const isLimitReached = count >= DAILY_GOAL_LIMIT;
    const displayCount = Math.min(count, DAILY_GOAL_LIMIT);
    const overflowNote = count > DAILY_GOAL_LIMIT
      ? ` Historische Daten enthalten ${count} Ziele und bleiben unverändert sichtbar.`
      : "";

    goalLimitStatus.classList.toggle("goal-limit-reached", isLimitReached);
    goalLimitStatus.innerHTML = `
      <strong>${displayCount} / ${DAILY_GOAL_LIMIT} Ziele${count > DAILY_GOAL_LIMIT ? ` (${count} vorhanden)` : ""}</strong>
      <span>${isLimitReached
        ? `Tageslimit erreicht. Es können keine weiteren Ziele für diesen Tag angelegt werden.${overflowNote}`
        : `Für diesen Arbeitstag können noch ${DAILY_GOAL_LIMIT - count} Ziel(e) angelegt werden.`}
      </span>
    `;
    saveGoalButton.disabled = isLimitReached;
  } catch (error) {
    goalLimitStatus.classList.remove("goal-limit-reached");
    goalLimitStatus.innerHTML = `<strong>Ziel-Limit nicht verfügbar</strong><span>${escapeHtml(error.message)}</span>`;
    saveGoalButton.disabled = false;
  }
}

async function createGoal(event) {
  event.preventDefault();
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

  try {
    await apiRequest("/api/goals", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    summaryDateInput.value = payload.date;
    summaryWeekInput.value = getIsoWeekValue(payload.date);
    form.reset();
    acceptanceTestsEditor.innerHTML = "";
    updateAcceptanceRequirementUi();
    clearValidationErrors();
    setDefaultDateValues();
    showMessage("Tagesziel wurde gespeichert.");
    await Promise.all([refreshData(), updateGoalLimitStatus()]);
  } catch (error) {
    if (error.fieldErrors && Object.keys(error.fieldErrors).length > 0) {
      applyServerFieldErrors(error.fieldErrors);
    }
    showMessage(error.message, "error");
  }
}

async function completeGoal(goalId, status, reflection, testResults, controls, goalDate) {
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

    summaryDateInput.value = goalDate;
    summaryWeekInput.value = getIsoWeekValue(goalDate);
    showMessage("Tagesziel wurde abgeschlossen.");
    await refreshData();
  } catch (error) {
    showMessage(error.message, "error");
    controls.forEach((control) => {
      control.disabled = false;
    });
  }
}

function renderDailySummary(summary) {
  const noCompletedGoals = summary.completedTotal === 0;
  const rateText = noCompletedGoals ? "Noch keine abgeschlossenen Ziele" : `${summary.completionRate} %`;

  dailySummaryContainer.innerHTML = `
    <div class="summary-overview">
      <div>
        <p class="summary-label">${escapeHtml(formatDate(summary.date))}</p>
        <strong class="summary-rate">${escapeHtml(rateText)}</strong>
        <p class="summary-caption">Tagesquote</p>
      </div>
      <div class="summary-progress" aria-label="Tagesquote ${escapeHtml(String(summary.completionRate))} Prozent">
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
    ? `<div class="history-detail"><strong>Reflexion</strong><p>${escapeHtml(goal.reflection)}</p></div>`
    : "";
  const completedAt = goal.completedAt
    ? `<div class="history-detail"><strong>Abgeschlossen</strong><p>${escapeHtml(formatDateTime(goal.completedAt))}</p></div>`
    : "";
  const planningQuality = goal.planningQuality
    ? `<div class="history-detail"><strong>Planungsqualität</strong><p>${escapeHtml(planningQualityLabels[goal.planningQuality] || goal.planningQuality)}</p></div>`
    : "";
  const planningQualityReason = goal.planningQualityReason
    ? `<div class="history-detail"><strong>Begründung Planungsqualität</strong><p>${escapeHtml(goal.planningQualityReason)}</p></div>`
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
    <article class="goal-card">
      <div class="goal-card-header">
        <div>
          <p class="goal-date">${escapeHtml(formatDate(goal.date))}</p>
          ${renderGoalType(goal)}
          <h3>${escapeHtml(goal.title)}</h3>
        </div>

        <span class="status-badge status-${escapeHtml(goal.status)}">
          ${escapeHtml(statusLabels[goal.status] || goal.status)}
        </span>
      </div>

      <dl class="smart-fields">
        ${renderField("S", "Spezifisch", goal.specific)}
        ${renderField("M", "Messbar", goal.measurable)}
        ${renderField("A", "Attraktiv", goal.attractive)}
        ${renderField("R", "Realistisch", goal.realistic)}
        ${renderField("T", "Terminiert", formatDateTime(goal.terminated))}
      </dl>

      ${renderAcceptanceTests(goal, goal.status === "planned" ? "display" : "history")}

      ${goal.status === "planned" ? renderCompletionControls(goal) : renderCompletionResult(goal)}
    </article>
  `).join("");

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
        <p>${escapeHtml(goal.reflection)}</p>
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
      ${goal.planningQualityReason ? `<div class="completion-detail"><strong>Begründung</strong><p>${escapeHtml(goal.planningQualityReason)}</p></div>` : ""}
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
      if (!planningQuality) return;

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

        summaryDateInput.value = goalDate;
        showMessage("Planungsqualität wurde gespeichert.");
        await refreshData();
      } catch (error) {
        showMessage(error.message, "error");
        qualitySelect.disabled = false;
        reasonInput.disabled = false;
        saveButton.disabled = qualitySelect.value === "";
      }
    });
  });
}

function renderField(letter, label, value) {
  return `
    <div class="smart-field">
      <dt><strong>${letter}</strong> - ${label}</dt>
      <dd>${escapeHtml(value)}</dd>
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

addAcceptanceTestButton.addEventListener("click", () => addAcceptanceTestEditor());
goalDateInput.addEventListener("change", updateGoalLimitStatus);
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
  await Promise.all([loadDailySummary(), loadGoals(), loadDayClosure()]);
});
summaryWeekInput.addEventListener("change", loadWeeklySummary);
async function handlePilotPeriodChange() {
  savePilotPeriod();
  await loadPilotSummary();
}

pilotStartDateInput.addEventListener("input", savePilotPeriod);
pilotEndDateInput.addEventListener("input", savePilotPeriod);
pilotStartDateInput.addEventListener("change", handlePilotPeriodChange);
pilotEndDateInput.addEventListener("change", handlePilotPeriodChange);
window.addEventListener("pagehide", savePilotPeriod);
pilotReviewForm.addEventListener("submit", savePilotReview);
historyReloadButton.addEventListener("click", loadHistory);

navLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    showAppPage(link.dataset.navPage, { updateHash: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});
window.addEventListener("hashchange", () => showAppPage(getRequestedPage()));

showAppPage(getRequestedPage());
setDefaultDateValues();
savePilotPeriod();
Promise.all([refreshData(), updateGoalLimitStatus()]);

if (goalTypeInput) {
  goalTypeInput.addEventListener("change", updateAcceptanceRequirementUi);
  updateAcceptanceRequirementUi();
}
