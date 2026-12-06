const form = document.getElementById("coach-filters");
const search = document.getElementById("coach-search");
const sport = document.getElementById("sport-filter");
const state = document.getElementById("state-filter");
const division = document.getElementById("division-filter");
const clearFilters = document.getElementById("clear-filters");
const list = document.getElementById("coach-list");
const message = document.getElementById("coach-message");

let requestId = 0;
let savedCoachIds = new Set();

function buildQuery() {
  const parameters = new URLSearchParams();

  if (search.value.trim()) parameters.set("q", search.value.trim());
  if (sport.value) parameters.set("sport", sport.value);
  if (state.value) parameters.set("state", state.value);
  if (division.value) parameters.set("division", division.value);

  return parameters.toString();
}

function saveButton(coach) {
  const button = document.createElement("button");
  button.className = "nav-button save-coach";
  button.type = "button";
  button.dataset.coachId = coach.id;
  button.textContent = savedCoachIds.has(coach.id) ? "Saved" : "Save coach";
  button.setAttribute("aria-pressed", String(savedCoachIds.has(coach.id)));
  button.addEventListener("click", () => toggleSavedCoach(coach, button));
  return button;
}

function displayCoaches(coaches) {
  list.replaceChildren();

  for (const coach of coaches) {
    const card = document.createElement("article");
    card.className = "feature-card";

    const name = document.createElement("h2");
    name.textContent = coach.name;

    const details = document.createElement("p");
    const coachDivision = coach.division || "Unknown";
    details.textContent = `${coach.college} | ${coach.sport} | ${coach.state} | ${coachDivision} | Checked ${coach.checked_date}`;

    const link = document.createElement("a");
    link.href = coach.source_url;
    link.textContent = "Official athletics page";
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    card.append(name, details, link, saveButton(coach));

    if (coach.email) {
      const email = document.createElement("p");
      const mailto = document.createElement("a");
      mailto.href = `mailto:${coach.email}`;
      mailto.textContent = coach.email;
      email.append(mailto);
      card.append(email);
    }

    list.append(card);
  }
}

async function loadSavedCoachIds() {
  const response = await fetch("/api/saved-coaches/ids", { credentials: "same-origin" });
  if (response.status === 401) {
    window.location.replace("/login.html");
    return false;
  }
  if (!response.ok) throw new Error("Unable to load your saved coaches.");
  const { coachIds } = await response.json();
  savedCoachIds = new Set(coachIds);
  return true;
}

async function toggleSavedCoach(coach, button) {
  const isSaved = savedCoachIds.has(coach.id);
  button.disabled = true;
  message.textContent = "";

  try {
    const response = await fetch(
      isSaved ? `/api/saved-coaches/${encodeURIComponent(coach.id)}` : "/api/saved-coaches",
      {
        method: isSaved ? "DELETE" : "POST",
        headers: isSaved ? undefined : { "Content-Type": "application/json" },
        body: isSaved ? undefined : JSON.stringify({ coachId: coach.id }),
        credentials: "same-origin"
      }
    );
    if (response.status === 401) {
      window.location.replace("/login.html");
      return;
    }
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || "Unable to update saved coach.");
    }

    if (isSaved) savedCoachIds.delete(coach.id);
    else savedCoachIds.add(coach.id);
    button.textContent = isSaved ? "Save coach" : "Saved";
    button.setAttribute("aria-pressed", String(!isSaved));
    message.textContent = isSaved ? `${coach.name} removed from saved coaches.` : `${coach.name} saved.`;
  } catch (error) {
    message.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

async function loadCoaches() {
  const currentRequest = ++requestId;
  message.textContent = "Loading coaches...";

  try {
    const query = buildQuery();
    const response = await fetch(`/api/coaches${query ? `?${query}` : ""}`);

    if (!response.ok) {
      throw new Error("Unable to load coaches. Please try again.");
    }

    const { coaches } = await response.json();

    if (currentRequest !== requestId) return;

    displayCoaches(coaches);
    message.textContent = coaches.length
      ? `${coaches.length} contact${coaches.length === 1 ? "" : "s"} found.`
      : "No coaches match those filters.";
  } catch (error) {
    if (currentRequest !== requestId) return;
    list.replaceChildren();
    message.textContent = error.message;
  }
}

function resetFilters() {
  form.reset();
  loadCoaches();
}

form.addEventListener("submit", event => {
  event.preventDefault();
  loadCoaches();
});

search.addEventListener("input", loadCoaches);
sport.addEventListener("change", loadCoaches);
state.addEventListener("change", loadCoaches);
division.addEventListener("change", loadCoaches);
clearFilters.addEventListener("click", resetFilters);

async function initialize() {
  try {
    if (await loadSavedCoachIds()) await loadCoaches();
  } catch (error) {
    message.textContent = error.message;
  }
}

initialize();
