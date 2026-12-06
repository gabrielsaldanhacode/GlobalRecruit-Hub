
const dashboard = document.querySelector(".dashboard-container");
const athleteEmail = document.getElementById("athlete-email");
const logoutButton = document.getElementById("logout-button");
const dashboardMessage = document.getElementById("dashboard-message");
const downloadPdf = document.getElementById("download-pdf");
const pdfLayout = document.getElementById("pdf-layout");

downloadPdf.addEventListener("click", async event => {
  event.preventDefault();
  dashboardMessage.textContent = "";
  try {
    const endpoint = new URL(downloadPdf.href, window.location.origin);
    endpoint.searchParams.set("layout", pdfLayout.value);
    const response = await fetch(endpoint, { credentials: "same-origin" });
    if (response.status === 401) {
      window.location.replace("/login.html");
      return;
    }
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Unable to download PDF.");
    }
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = `recruiting-profile-${pdfLayout.value}.pdf`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) {
    dashboardMessage.textContent = error.message;
    dashboardMessage.classList.add("error");
  }
});

async function loadDashboard() {
  try {
    const response = await fetch("/api/auth/me", {
      credentials: "same-origin"
    });

    if (response.status === 401) {
      window.location.replace("/login.html");
      return;
    }

    if (!response.ok) {
      throw new Error("Unable to load your account.");
    }

    const data = await response.json();

    athleteEmail.textContent = `Signed in as ${data.athlete.email}`;
    dashboard.hidden = false;
  } catch (error) {
    dashboard.hidden = false;
    dashboardMessage.textContent = error.message;
    dashboardMessage.classList.add("error");
    logoutButton.disabled = true;
  }
}

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;

  try {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin"
    });

    if (!response.ok) {
      throw new Error("Unable to log out. Please try again.");
    }

    window.location.replace("/login.html");
  } catch (error) {
    dashboardMessage.textContent = error.message;
    dashboardMessage.classList.add("error");
    logoutButton.disabled = false;
  }
});

loadDashboard();
