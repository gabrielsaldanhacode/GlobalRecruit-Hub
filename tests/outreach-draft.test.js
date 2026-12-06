const { missingProfileFields, createOutreachDraft } = require("../src/services/outreachDraft");

const profile = {
  full_name: "Alex Athlete",
  country: "Brazil",
  sport: "Men's Soccer",
  position: "Midfielder",
  gpa: 3.8,
  academic_context: "Computer Science",
  graduation_year: 2027,
  highlight_url: "https://example.com/highlights"
};

const coach = {
  id: "madonna-mark-zathey",
  name: "Mark Zathey",
  college: "Madonna University",
  sport: "Men's Soccer"
};

test("identifies the profile information needed for a truthful outreach draft", () => {
  expect(missingProfileFields(null)).toEqual(["profile"]);
  expect(missingProfileFields({ full_name: "Alex" })).toEqual(expect.arrayContaining([
    "country", "sport", "position", "graduation_year", "academic details"
  ]));
  expect(missingProfileFields(profile)).toEqual([]);
});

test("creates a professional draft using only profile and selected-coach details", () => {
  const draft = createOutreachDraft(profile, coach);

  expect(draft.subject).toBe("Alex Athlete | Men's Soccer prospect | 2027");
  expect(draft.body).toContain("Hello Coach Zathey,");
  expect(draft.body).toContain("Brazil Men's Soccer Midfielder prospect graduating in 2027");
  expect(draft.body).toContain("3.80 GPA");
  expect(draft.body).toContain("Madonna University");
  expect(draft.body).not.toContain("highlights");
  expect(draft.body).not.toContain("scholarship");
});

test("uses academic context only when no GPA is supplied", () => {
  const draft = createOutreachDraft({ ...profile, gpa: null }, coach);
  expect(draft.body).toContain("My academic focus is Computer Science.");
});
