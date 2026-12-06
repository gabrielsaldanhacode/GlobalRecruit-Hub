const coaches = require("../src/data/coaches");
const router = require("../src/routes/coachRoutes");

const handler = router.stack.find(layer => layer.route).route.stack[0].handle;

function createResponse() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn()
  };
}

test("directory has five distinct official sources with filter data", () => {
  expect(coaches).toHaveLength(5);
  expect(new Set(coaches.map(coach => coach.college)).size).toBe(5);

  for (const coach of coaches) {
    expect(coach.id).toMatch(/^[a-z0-9-]+$/);
    expect(coach.name).toBeTruthy();
    expect(coach.sport).toBeTruthy();
    expect(coach.state).toBeTruthy();
    expect(coach.division).toBeTruthy();
    expect(coach.source_url).toMatch(/^https:\/\//);
    expect(coach.checked_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    if (coach.email) {
      expect(coach.email).toContain("@");
    }
  }
});

test("search matches coach and school, ignoring case", () => {
  expect(router.searchCoaches(" zathey ")).toHaveLength(1);
  expect(router.searchCoaches("AQUINAS")[0].name).toBe("Luke Ruff");
  expect(router.searchCoaches("no such school")).toEqual([]);
});

test("filters combine sport, state, and division", () => {
  const naiaMichigan = router.filterCoaches({
    sport: "Men's Soccer",
    state: "Michigan",
    division: "NAIA"
  });

  expect(naiaMichigan).toHaveLength(3);
  expect(naiaMichigan.map(coach => coach.name)).toEqual([
    "Mark Zathey",
    "Will Dyer",
    "Luke Ruff"
  ]);

  expect(router.filterCoaches({ division: "NCAA Division II" })[0].name).toBe("Chris Hughes");
  expect(router.filterCoaches({ division: "NCAA Division III" })[0].name).toBe("Ryan Souders");
  expect(router.filterCoaches({ state: "Ohio" })).toEqual([]);
});

test("API returns filtered results, empty results, and rejects invalid filter input", () => {
  const filteredResponse = createResponse();

  handler(
    {
      query: {
        state: "Michigan",
        division: "NAIA"
      }
    },
    filteredResponse
  );

  expect(filteredResponse.json).toHaveBeenCalledTimes(1);
  expect(filteredResponse.json.mock.calls[0][0].coaches).toHaveLength(3);

  const emptyResponse = createResponse();
  handler({ query: { q: "no such school" } }, emptyResponse);
  expect(emptyResponse.json).toHaveBeenCalledWith({ coaches: [] });

  const invalidResponse = createResponse();
  handler({ query: { division: "x".repeat(61) } }, invalidResponse);
  expect(invalidResponse.status).toHaveBeenCalledWith(400);
});
