jest.mock("../src/config/db", () => ({ query: jest.fn() }));

const pool = require("../src/config/db");
const model = require("../src/models/savedCoachModel");

beforeEach(() => jest.resetAllMocks());

test("lists saved coach IDs in saved order for one athlete", async () => {
  pool.query.mockResolvedValue({ rows: [{ coach_id: "a" }, { coach_id: "b" }] });

  await expect(model.listCoachIds("7")).resolves.toEqual(["a", "b"]);
  expect(pool.query).toHaveBeenCalledWith(expect.stringContaining("WHERE athlete_id = $1"), ["7"]);
});

test("uses a conflict-safe insert so a saved coach cannot be duplicated", async () => {
  pool.query.mockResolvedValue({ rows: [{ coach_id: "a" }] });

  await expect(model.save("7", "a")).resolves.toBe(true);
  expect(pool.query).toHaveBeenCalledWith(expect.stringContaining("ON CONFLICT (athlete_id, coach_id) DO NOTHING"), ["7", "a"]);
});

test("removes only one athlete's saved relationship", async () => {
  pool.query.mockResolvedValue({ rows: [] });

  await expect(model.remove("7", "a")).resolves.toBe(false);
  expect(pool.query).toHaveBeenCalledWith(expect.stringContaining("athlete_id = $1 AND coach_id = $2"), ["7", "a"]);
});
