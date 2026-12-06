const message = document.getElementById("tracker-message");
const form = document.getElementById("outreach-log-form");
const coachSelect = document.getElementById("tracker-coach");
const dateInput = document.getElementById("tracker-date");
const channelSelect = document.getElementById("tracker-channel");
const statusSelect = document.getElementById("tracker-status");
const history = document.getElementById("outreach-history");

function today() {
  return new Date().toISOString().slice(0, 10);
}

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
  message.classList.toggle("success", !isError && Boolean(text));
}

function label(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function options(selected, values) {
  return values.map(value => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label(value);
    option.selected = value === selected;
    return option;
  });
}

function recordCard(record) {
  const card = document.createElement("article");
  card.className = "feature-card";
  const title = document.createElement("h3");
  title.textContent = `${record.coach.name} · ${record.coach.college}`;
  const details = document.createElement("p");
  details.textContent = `${record.coach.sport} | ${record.coach.state}`;
  const fields = document.createElement("div");
  fields.className = "record-fields";
  const date = document.createElement("input");
  date.type = "date";
  date.value = record.outreach_date.slice(0, 10);
  date.setAttribute("aria-label", `Outreach date for ${record.coach.name}`);
  const channel = document.createElement("select");
  channel.setAttribute("aria-label", `Contact channel for ${record.coach.name}`);
  channel.append(...options(record.channel, ["email", "phone", "other"]));
  const status = document.createElement("select");
  status.setAttribute("aria-label", `Outreach status for ${record.coach.name}`);
  status.append(...options(record.status, ["planned", "sent", "replied"]));
  const update = document.createElement("button");
  update.className = "nav-button";
  update.type = "button";
  update.textContent = "Save update";
  update.addEventListener("click", () => updateRecord(record.id, { outreachDate: date.value, channel: channel.value, status: status.value }, update));
  fields.append(date, channel, status, update);
  card.append(title, details, fields);
  return card;
}

async function responseData(response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Unable to save outreach record.");
  return data;
}

async function updateRecord(id, values, button) {
  button.disabled = true;
  try {
    await responseData(await fetch(`/api/outreach-log/${encodeURIComponent(id)}`, {
      method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values)
    }));
    showMessage("Outreach record updated.");
    await loadHistory();
  } catch (error) {
    showMessage(error.message, true);
    button.disabled = false;
  }
}

async function loadSavedCoaches() {
  const response = await fetch("/api/saved-coaches", { credentials: "same-origin" });
  if (response.status === 401) return window.location.replace("/login.html");
  const { coaches } = await responseData(response);
  const requestedCoach = new URLSearchParams(window.location.search).get("coach");
  coachSelect.replaceChildren();
  if (!coaches.length) {
    const option = new Option("Save a coach before logging outreach", "");
    coachSelect.append(option);
    coachSelect.disabled = true;
    form.querySelector("button").disabled = true;
    return;
  }
  coachSelect.append(...coaches.map(coach => new Option(`${coach.name} — ${coach.college}`, coach.id, false, coach.id === requestedCoach)));
}

async function loadHistory() {
  const response = await fetch("/api/outreach-log", { credentials: "same-origin" });
  if (response.status === 401) return window.location.replace("/login.html");
  const { outreach } = await responseData(response);
  history.replaceChildren(...outreach.map(recordCard));
  if (!outreach.length) history.textContent = "No outreach records yet. Add one above when you are ready.";
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const button = form.querySelector("button");
  button.disabled = true;
  try {
    await responseData(await fetch("/api/outreach-log", {
      method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ coachId: coachSelect.value, outreachDate: dateInput.value, channel: channelSelect.value, status: statusSelect.value })
    }));
    showMessage("Outreach record saved.");
    statusSelect.value = "planned";
    await loadHistory();
  } catch (error) {
    showMessage(error.message, true);
  } finally {
    button.disabled = false;
  }
});

dateInput.value = today();
Promise.all([loadSavedCoaches(), loadHistory()]).catch(error => showMessage(error.message, true));
