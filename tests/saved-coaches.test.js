jest.mock("../src/models/savedCoachModel", () => ({
  listCoachIds: jest.fn(),
  save: jest.fn(),
  remove: jest.fn()
}));

const savedCoachModel = require("../src/models/savedCoachModel");
const router = require("../src/routes/savedCoachRoutes");

const auth = router.stack.find(layer => !layer.route).handle;
const handler = (method, path) => router.stack
  .find(layer => layer.route?.methods[method] && layer.route.path === path)
  .route.stack[0].handle;

function context({ body, params, athleteId = "1" } = {}) {
  const req = { body, params: params || {}, session: { athleteId } };
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    end: jest.fn().mockReturnThis()
  };
  return { req, res };
}

beforeEach(() => jest.resetAllMocks());

test("requires a session for saved-coach routes", () => {
  const { req, res } = context({ athleteId: undefined });
  delete req.session.athleteId;
  const next = jest.fn();

  auth(req, res, next);

  expect(res.status).toHaveBeenCalledWith(401);
  expect(next).not.toHaveBeenCalled();
});

test("lists only the signed-in athlete's saved catalog entries", async () => {
  savedCoachModel.listCoachIds.mockResolvedValue(["madonna-mark-zathey"]);
  const { req, res } = context();

  await handler("get", "/")(req, res);

  expect(savedCoachModel.listCoachIds).toHaveBeenCalledWith("1");
  expect(res.json).toHaveBeenCalledWith({
    coaches: [expect.objectContaining({ id: "madonna-mark-zathey", college: "Madonna University" })]
  });
});

test("returns saved IDs for the signed-in athlete and ignores a retired catalog ID", async () => {
  savedCoachModel.listCoachIds.mockResolvedValue(["madonna-mark-zathey", "retired-coach"]);
  const ids = context();
  await handler("get", "/ids")(ids.req, ids.res);
  expect(ids.res.json).toHaveBeenCalledWith({ coachIds: ["madonna-mark-zathey", "retired-coach"] });

  const list = context();
  await handler("get", "/")(list.req, list.res);
  expect(list.res.json).toHaveBeenCalledWith({
    coaches: [expect.objectContaining({ id: "madonna-mark-zathey" })]
  });
});

test("saves a known coach once and does not accept arbitrary contact IDs", async () => {
  savedCoachModel.save.mockResolvedValue(true);
  const { req, res } = context({ body: { coachId: "madonna-mark-zathey" } });

  await handler("post", "/")(req, res);

  expect(savedCoachModel.save).toHaveBeenCalledWith("1", "madonna-mark-zathey");
  expect(res.status).toHaveBeenCalledWith(201);
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ saved: true }));

  const invalid = context({ body: { coachId: "not-a-directory-coach" } });
  await handler("post", "/")(invalid.req, invalid.res);
  expect(invalid.res.status).toHaveBeenCalledWith(400);
  expect(savedCoachModel.save).toHaveBeenCalledTimes(1);
});

test("treats an already-saved coach as a successful request", async () => {
  savedCoachModel.save.mockResolvedValue(false);
  const { req, res } = context({ body: { coachId: "madonna-mark-zathey" } });

  await handler("post", "/")(req, res);

  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ saved: true }));
});

test("unsaves using the athlete ID from the session and rejects unknown coaches", async () => {
  savedCoachModel.remove.mockResolvedValue(true);
  const { req, res } = context({ params: { coachId: "madonna-mark-zathey" } });

  await handler("delete", "/:coachId")(req, res);

  expect(savedCoachModel.remove).toHaveBeenCalledWith("1", "madonna-mark-zathey");
  expect(res.status).toHaveBeenCalledWith(204);
  expect(res.end).toHaveBeenCalled();

  const invalid = context({ params: { coachId: "not-a-directory-coach" } });
  await handler("delete", "/:coachId")(invalid.req, invalid.res);
  expect(invalid.res.status).toHaveBeenCalledWith(404);
});

test("does not leak database errors", async () => {
  savedCoachModel.listCoachIds.mockRejectedValue(new Error("database internals"));
  const { req, res } = context();

  await handler("get", "/")(req, res);

  expect(res.status).toHaveBeenCalledWith(500);
  expect(res.json).toHaveBeenCalledWith({ error: "Unable to load saved coaches." });
});

test("reports save and remove failures without leaking database details", async () => {
  savedCoachModel.save.mockRejectedValue(new Error("database internals"));
  const save = context({ body: { coachId: "madonna-mark-zathey" } });
  await handler("post", "/")(save.req, save.res);
  expect(save.res.status).toHaveBeenCalledWith(500);
  expect(save.res.json).toHaveBeenCalledWith({ error: "Unable to save coach." });

  savedCoachModel.remove.mockRejectedValue(new Error("database internals"));
  const remove = context({ params: { coachId: "madonna-mark-zathey" } });
  await handler("delete", "/:coachId")(remove.req, remove.res);
  expect(remove.res.status).toHaveBeenCalledWith(500);
  expect(remove.res.json).toHaveBeenCalledWith({ error: "Unable to remove saved coach." });
});
