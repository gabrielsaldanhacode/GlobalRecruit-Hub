const list = document.getElementById("saved-coach-list");
const message = document.getElementById("saved-coach-message");

function coachCard(coach) {
  const card = document.createElement("article");
  card.className = "feature-card";

  const name = document.createElement("h2");
  name.textContent = coach.name;
  const details = document.createElement("p");
  details.textContent = `${coach.college} | ${coach.sport} | ${coach.state} | ${coach.division || "Unknown"}`;
  const source = document.createElement("a");
  source.href = coach.source_url;
  source.textContent = "Official athletics page";
  source.target = "_blank";
  source.rel = "noopener noreferrer";
  const remove = document.createElement("button");
  remove.className = "nav-button save-coach";
  remove.type = "button";
  remove.textContent = "Remove";
  remove.addEventListener("click", () => removeCoach(coach, card, remove));

  const draft = document.createElement("a");
  draft.className = "button compact-button";
  draft.href = `/outreach.html?coach=${encodeURIComponent(coach.id)}`;
  draft.textContent = "Draft outreach";

  const track = document.createElement("a");
  track.className = "button compact-button";
  track.href = `/outreach-tracker.html?coach=${encodeURIComponent(coach.id)}`;
  track.textContent = "Log outreach";

  card.append(name, details, source, draft, track, remove);
  return card;
}

async function removeCoach(coach, card, button) {
  button.disabled = true;
  try {
    const response = await fetch(`/api/saved-coaches/${encodeURIComponent(coach.id)}`, {
      method: "DELETE", credentials: "same-origin"
    });
    if (response.status === 401) {
      window.location.replace("/login.html");
      return;
    }
    if (!response.ok) throw new Error("Unable to remove saved coach.");
    card.remove();
    message.textContent = `${coach.name} removed from saved coaches.`;
    if (!list.children.length) message.textContent = "You have no saved coaches yet. Browse the directory to add one.";
  } catch (error) {
    message.textContent = error.message;
    button.disabled = false;
  }
}

async function loadSavedCoaches() {
  message.textContent = "Loading saved coaches...";
  try {
    const response = await fetch("/api/saved-coaches", { credentials: "same-origin" });
    if (response.status === 401) {
      window.location.replace("/login.html");
      return;
    }
    if (!response.ok) throw new Error("Unable to load saved coaches.");
    const { coaches } = await response.json();
    list.replaceChildren(...coaches.map(coachCard));
    message.textContent = coaches.length
      ? `${coaches.length} saved coach${coaches.length === 1 ? "" : "es"}.`
      : "You have no saved coaches yet. Browse the directory to add one.";
  } catch (error) {
    message.textContent = error.message;
  }
}

loadSavedCoaches();
