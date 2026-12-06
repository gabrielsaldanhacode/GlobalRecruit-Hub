const context = document.getElementById("outreach-context");
const message = document.getElementById("outreach-message");
const form = document.getElementById("outreach-form");
const subject = document.getElementById("outreach-subject");
const body = document.getElementById("outreach-body");
const copyButton = document.getElementById("copy-draft");
const mailto = document.getElementById("open-mailto");
const logOutreach = document.getElementById("log-outreach");

function mailtoUrl(email) {
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject.value)}&body=${encodeURIComponent(body.value)}`;
}

async function loadDraft() {
  const coachId = new URLSearchParams(window.location.search).get("coach");
  if (!coachId) {
    context.textContent = "Choose a saved coach before drafting outreach.";
    return;
  }

  try {
    const response = await fetch("/api/outreach/draft", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ coachId })
    });
    if (response.status === 401) {
      window.location.replace("/login.html");
      return;
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to create outreach draft.");

    context.textContent = `Draft for ${data.coach.name} at ${data.coach.college}.`;
    logOutreach.href = `/outreach-tracker.html?coach=${encodeURIComponent(data.coach.id)}`;
    subject.value = data.draft.subject;
    body.value = data.draft.body;
    if (data.coach.email) {
      mailto.href = mailtoUrl(data.coach.email);
    } else {
      mailto.hidden = true;
      message.textContent = "This contact has no public email listed. Use the official athletics page to reach the program.";
    }
    form.hidden = false;
  } catch (error) {
    context.textContent = error.message;
  }
}

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(`Subject: ${subject.value}\n\n${body.value}`);
    message.textContent = "Draft copied. Review it, attach your recruiting PDF manually, and send it from your own email account.";
  } catch {
    message.textContent = "Copy is unavailable in this browser. Select the subject and draft manually.";
  }
});

mailto.addEventListener("click", event => {
  if (!mailto.href || mailto.hidden) return;
  mailto.href = mailtoUrl(new URL(mailto.href).pathname);
  event.currentTarget.setAttribute("aria-label", "Open edited outreach draft in your email app");
});

loadDraft();
