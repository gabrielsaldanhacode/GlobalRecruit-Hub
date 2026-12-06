const fs = require("fs");
const path = require("path");

function publicFile(name) {
  return fs.readFileSync(path.join(__dirname, "../public", name), "utf8");
}

test("core pages offer a keyboard skip link and a main-content destination", () => {
  for (const page of ["index.html", "login.html", "register.html", "dashboard.html", "profile.html", "coaches.html", "saved-coaches.html", "outreach.html", "outreach-tracker.html"]) {
    const html = publicFile(page);
    expect(html).toContain('class="skip-link" href="#main-content"');
    expect(html).toContain('id="main-content"');
  }
});

test("directory and profile communicate freshness, outcome, and privacy boundaries", () => {
  const directory = publicFile("coaches.html");
  const dashboard = publicFile("dashboard.html");
  const profile = publicFile("profile.html");

  expect(directory).toContain("Contacts can change after their listed check date.");
  expect(directory).toContain("does not guarantee admission, immigration eligibility, roster placement, financial aid, or a scholarship.");
  expect(dashboard).toContain("private to your signed-in account");
  expect(profile).toContain("private to your signed-in account");
});

test("interactive controls receive a consistent visible keyboard focus style", () => {
  const css = publicFile("css/style.css");
  for (const selector of ["a:focus-visible", "button:focus-visible", "input:focus-visible", "select:focus-visible", "textarea:focus-visible"]) {
    expect(css).toContain(selector);
  }
  expect(css).toContain("outline: 3px solid #78c2ff");
});
