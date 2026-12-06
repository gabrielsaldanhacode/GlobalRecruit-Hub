jest.mock("../src/config/db", () => ({ query: jest.fn() }));

const pool = require("../src/config/db");
const model = require("../src/models/outreachLogModel");

beforeEach(() => jest.resetAllMocks());

test("lists outreach only for the requested athlete in newest activity order", async () => {
  pool.query.mockResolvedValue({ rows: [] });

  await expect(model.listByAthleteId("7")).resolves.toEqual([]);
  expect(pool.query).toHaveBeenCalledWith(expect.stringContaining("WHERE athlete_id = $1"), ["7"]);
  expect(pool.query).toHaveBeenCalledWith(expect.stringContaining("ORDER BY outreach_date DESC, id DESC"), ["7"]);
});

test("creates a parameterized athlete-owned outreach record", async () => {
  const outreach = { coach_id: "madonna-mark-zathey", outreach_date: "2026-12-06", channel: "email", status: "sent" };
  pool.query.mockResolvedValue({ rows: [{ id: "4", athlete_id: "7", ...outreach }] });

  await expect(model.create("7", outreach)).resolves.toEqual({ id: "4", athlete_id: "7", ...outreach });
  expect(pool.query).toHaveBeenCalledWith(expect.stringContaining("INSERT INTO outreach_log"),
    ["7", "madonna-mark-zathey", "2026-12-06", "email", "sent"]);
});

test("updates only a record owned by the signed-in athlete", async () => {
  const outreach = { outreach_date: "2026-12-07", channel: "phone", status: "replied" };
  pool.query.mockResolvedValue({ rows: [] });

  await expect(model.update("7", "4", outreach)).resolves.toBeNull();
  expect(pool.query).toHaveBeenCalledWith(expect.stringContaining("WHERE athlete_id = $1 AND id = $2"),
    ["7", "4", "2026-12-07", "phone", "replied"]);
});
