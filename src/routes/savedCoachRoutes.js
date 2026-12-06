const express = require("express");
const coaches = require("../data/coaches");
const savedCoachModel = require("../models/savedCoachModel");

const router = express.Router();
const coachById = new Map(coaches.map(coach => [coach.id, coach]));

function requireAthlete(req, res, next) {
  if (!req.session.athleteId) {
    return res.status(401).json({ error: "Authentication required." });
  }
  return next();
}

function knownCoach(coachId) {
  return typeof coachId === "string" && coachById.get(coachId);
}

router.use(requireAthlete);

router.get("/", async (req, res) => {
  try {
    const coachIds = await savedCoachModel.listCoachIds(req.session.athleteId);
    const savedCoaches = coachIds.map(id => coachById.get(id)).filter(Boolean);
    return res.json({ coaches: savedCoaches });
  } catch {
    return res.status(500).json({ error: "Unable to load saved coaches." });
  }
});

router.get("/ids", async (req, res) => {
  try {
    const coachIds = await savedCoachModel.listCoachIds(req.session.athleteId);
    return res.json({ coachIds });
  } catch {
    return res.status(500).json({ error: "Unable to load saved coaches." });
  }
});

router.post("/", async (req, res) => {
  const coach = knownCoach(req.body?.coachId);
  if (!coach) return res.status(400).json({ error: "Choose a coach from the directory." });

  try {
    const created = await savedCoachModel.save(req.session.athleteId, coach.id);
    return res.status(created ? 201 : 200).json({ coach, saved: true });
  } catch {
    return res.status(500).json({ error: "Unable to save coach." });
  }
});

router.delete("/:coachId", async (req, res) => {
  const coach = knownCoach(req.params.coachId);
  if (!coach) return res.status(404).json({ error: "Coach not found." });

  try {
    await savedCoachModel.remove(req.session.athleteId, coach.id);
    return res.status(204).end();
  } catch {
    return res.status(500).json({ error: "Unable to remove saved coach." });
  }
});

module.exports = router;
