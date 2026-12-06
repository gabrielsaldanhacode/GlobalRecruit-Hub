jest.mock("../src/models/profileModel", () => ({ findByAthleteId: jest.fn() }));
jest.mock("../src/models/savedCoachModel", () => ({ listCoachIds: jest.fn() }));

const profileModel = require("../src/models/profileModel");
const savedCoachModel = require("../src/models/savedCoachModel");
const router = require("../src/routes/outreachRoutes");

const auth = router.stack.find(layer => !layer.route).handle;
const createDraft = router.stack.find(layer => layer.route?.path === "/draft").route.stack[0].handle;
const profile = {
  full_name: "Alex Athlete", country: "Brazil", sport: "Men's Soccer", position: "Midfielder",
  academic_context: "Computer Science", gpa: 3.8, graduation_year: 2027
};

function context({ body, athleteId = "1" } = {}) {
  return {
    req: { body, session: { athleteId } },
    res: { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() }
  };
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

test("creates a draft only for a coach saved by the signed-in athlete", async () => {
  savedCoachModel.listCoachIds.mockResolvedValue(["madonna-mark-zathey"]);
  profileModel.findByAthleteId.mockResolvedValue(profile);
  const { req, res } = context({ body: { coachId: "madonna-mark-zathey" } });

  await createDraft(req, res);

  expect(savedCoachModel.listCoachIds).toHaveBeenCalledWith("1");
  expect(profileModel.findByAthleteId).toHaveBeenCalledWith("1");
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
    coach: expect.objectContaining({ id: "madonna-mark-zathey" }),
    draft: expect.objectContaining({ subject: expect.stringContaining("Alex Athlete") })
  }));
});

test("rejects arbitrary coaches, unsaved coaches, and incomplete profiles", async () => {
  const invalid = context({ body: { coachId: "unknown" } });
  await createDraft(invalid.req, invalid.res);
  expect(invalid.res.status).toHaveBeenCalledWith(400);

  savedCoachModel.listCoachIds.mockResolvedValue([]);
  profileModel.findByAthleteId.mockResolvedValue(profile);
  const unsaved = context({ body: { coachId: "madonna-mark-zathey" } });
  await createDraft(unsaved.req, unsaved.res);
  expect(unsaved.res.status).toHaveBeenCalledWith(403);

  savedCoachModel.listCoachIds.mockResolvedValue(["madonna-mark-zathey"]);
  profileModel.findByAthleteId.mockResolvedValue({ full_name: "Alex" });
  const incomplete = context({ body: { coachId: "madonna-mark-zathey" } });
  await createDraft(incomplete.req, incomplete.res);
  expect(incomplete.res.status).toHaveBeenCalledWith(422);
});

test("does not leak data-layer errors", async () => {
  savedCoachModel.listCoachIds.mockRejectedValue(new Error("database internals"));
  profileModel.findByAthleteId.mockResolvedValue(profile);
  const { req, res } = context({ body: { coachId: "madonna-mark-zathey" } });

  await createDraft(req, res);

  expect(res.status).toHaveBeenCalledWith(500);
  expect(res.json).toHaveBeenCalledWith({ error: "Unable to create outreach draft." });
});
