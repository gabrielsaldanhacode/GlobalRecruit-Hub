jest.mock("../src/models/outreachLogModel", () => ({ listByAthleteId: jest.fn(), create: jest.fn(), update: jest.fn() }));
jest.mock("../src/models/savedCoachModel", () => ({ listCoachIds: jest.fn() }));

const model = require("../src/models/outreachLogModel");
const savedCoachModel = require("../src/models/savedCoachModel");
const router = require("../src/routes/outreachLogRoutes");

const auth = router.stack.find(layer => !layer.route).handle;
const handler = (method, path) => router.stack
  .find(layer => layer.route?.methods[method] && layer.route.path === path)
  .route.stack[0].handle;
const valid = { coachId: "madonna-mark-zathey", outreachDate: "2026-12-06", channel: "email", status: "sent" };
const record = {
  id: "4", athlete_id: "1", coach_id: "madonna-mark-zathey", outreach_date: "2026-12-06",
  channel: "email", status: "sent"
};

function context({ body, params, athleteId = "1" } = {}) {
  const req = { body, params: params || {}, session: { athleteId } };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  return { req, res };
}

beforeEach(() => jest.resetAllMocks());

test("requires a signed-in athlete", () => {
  const { req, res } = context({ athleteId: undefined });
  delete req.session.athleteId;
  const next = jest.fn();
  auth(req, res, next);
  expect(res.status).toHaveBeenCalledWith(401);
  expect(next).not.toHaveBeenCalled();
});

test("continues to protected handlers for a signed-in athlete", () => {
  const { req, res } = context();
  const next = jest.fn();
  auth(req, res, next);
  expect(next).toHaveBeenCalledWith();
  expect(res.status).not.toHaveBeenCalled();
});

test("lists only the signed-in athlete's outreach records with reviewed coach details", async () => {
  model.listByAthleteId.mockResolvedValue([record]);
  const { req, res } = context();

  await handler("get", "/")(req, res);

  expect(model.listByAthleteId).toHaveBeenCalledWith("1");
  expect(res.json).toHaveBeenCalledWith({ outreach: [expect.objectContaining({
    id: "4", coach: expect.objectContaining({ id: "madonna-mark-zathey", college: "Madonna University" })
  })] });
});

test("creates outreach only for a saved directory coach", async () => {
  savedCoachModel.listCoachIds.mockResolvedValue(["madonna-mark-zathey"]);
  model.create.mockResolvedValue(record);
  const { req, res } = context({ body: valid });

  await handler("post", "/")(req, res);

  expect(savedCoachModel.listCoachIds).toHaveBeenCalledWith("1");
  expect(model.create).toHaveBeenCalledWith("1", {
    coach_id: "madonna-mark-zathey", outreach_date: "2026-12-06", channel: "email", status: "sent"
  });
  expect(res.status).toHaveBeenCalledWith(201);
  expect(res.json).toHaveBeenCalledWith({ outreach: expect.objectContaining({ id: "4" }) });
});

test("rejects unknown, unsaved, and invalid outreach details", async () => {
  const unknown = context({ body: { ...valid, coachId: "unknown" } });
  await handler("post", "/")(unknown.req, unknown.res);
  expect(unknown.res.status).toHaveBeenCalledWith(400);

  savedCoachModel.listCoachIds.mockResolvedValue([]);
  const unsaved = context({ body: valid });
  await handler("post", "/")(unsaved.req, unsaved.res);
  expect(unsaved.res.status).toHaveBeenCalledWith(403);

  const invalid = context({ body: { ...valid, outreachDate: "2026-02-30" } });
  await handler("post", "/")(invalid.req, invalid.res);
  expect(invalid.res.status).toHaveBeenCalledWith(400);
  expect(model.create).not.toHaveBeenCalled();
});

test("updates only a valid outreach record owned by the signed-in athlete", async () => {
  model.update.mockResolvedValue({ ...record, status: "replied" });
  const { req, res } = context({
    params: { id: "4" }, body: { outreachDate: "2026-12-06", channel: "email", status: "replied" }
  });

  await handler("patch", "/:id")(req, res);

  expect(model.update).toHaveBeenCalledWith("1", "4", {
    coach_id: undefined, outreach_date: "2026-12-06", channel: "email", status: "replied"
  });
  expect(res.json).toHaveBeenCalledWith({ outreach: expect.objectContaining({ status: "replied" }) });
});

test("rejects invalid IDs and does not leak data-layer errors", async () => {
  const invalid = context({ params: { id: "wrong" }, body: valid });
  await handler("patch", "/:id")(invalid.req, invalid.res);
  expect(invalid.res.status).toHaveBeenCalledWith(404);

  model.listByAthleteId.mockRejectedValue(new Error("database internals"));
  const list = context();
  await handler("get", "/")(list.req, list.res);
  expect(list.res.status).toHaveBeenCalledWith(500);
  expect(list.res.json).toHaveBeenCalledWith({ error: "Unable to load outreach records." });
});

test("handles create and update failures without exposing database details", async () => {
  savedCoachModel.listCoachIds.mockRejectedValue(new Error("database internals"));
  const create = context({ body: valid });
  await handler("post", "/")(create.req, create.res);
  expect(create.res.status).toHaveBeenCalledWith(500);
  expect(create.res.json).toHaveBeenCalledWith({ error: "Unable to save outreach record." });

  model.update.mockRejectedValue(new Error("database internals"));
  const update = context({
    params: { id: "4" }, body: { outreachDate: "2026-12-06", channel: "email", status: "planned" }
  });
  await handler("patch", "/:id")(update.req, update.res);
  expect(update.res.status).toHaveBeenCalledWith(500);
  expect(update.res.json).toHaveBeenCalledWith({ error: "Unable to update outreach record." });
});

test("reports a missing record without changing another athlete's history", async () => {
  model.update.mockResolvedValue(null);
  const { req, res } = context({
    params: { id: "999" }, body: { outreachDate: "2026-12-06", channel: "other", status: "planned" }
  });
  await handler("patch", "/:id")(req, res);
  expect(res.status).toHaveBeenCalledWith(404);
});
