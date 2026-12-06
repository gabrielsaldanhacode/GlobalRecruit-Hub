const form = document.getElementById("coach-filters");
const search = document.getElementById("coach-search");
const sport = document.getElementById("sport-filter");
const state = document.getElementById("state-filter");
const division = document.getElementById("division-filter");
const clearFilters = document.getElementById("clear-filters");
const list = document.getElementById("coach-list");
const message = document.getElementById("coach-message");

let requestId = 0;

function buildQuery() {
  const parameters = new URLSearchParams();

  if (search.value.trim()) parameters.set("q", search.value.trim());
  if (sport.value) parameters.set("sport", sport.value);
  if (state.value) parameters.set("state", state.value);
  if (division.value) parameters.set("division", division.value);

  return parameters.toString();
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

    card.append(name, details, link);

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

loadCoaches();
