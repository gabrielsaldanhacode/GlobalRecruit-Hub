const express = require("express");
const coaches = require("../data/coaches");
const profileModel = require("../models/profileModel");
const savedCoachModel = require("../models/savedCoachModel");
const { missingProfileFields, createOutreachDraft } = require("../services/outreachDraft");

const router = express.Router();
const coachById = new Map(coaches.map(coach => [coach.id, coach]));

router.use((req, res, next) => {
  if (!req.session.athleteId) return res.status(401).json({ error: "Authentication required." });
  return next();
});

router.post("/draft", async (req, res) => {
  const coachId = req.body?.coachId;
  const coach = typeof coachId === "string" ? coachById.get(coachId) : null;
  if (!coach) return res.status(400).json({ error: "Choose a coach from your saved list." });

  try {
    const [savedCoachIds, profile] = await Promise.all([
      savedCoachModel.listCoachIds(req.session.athleteId),
      profileModel.findByAthleteId(req.session.athleteId)
    ]);

    if (!savedCoachIds.includes(coachId)) {
      return res.status(403).json({ error: "Save this coach before creating an outreach draft." });
    }

    const missing = missingProfileFields(profile);
    if (missing.length) {
      return res.status(422).json({
        error: `Complete your profile before drafting outreach. Missing: ${missing.join(", ")}.`
      });
    }

    return res.json({ coach, draft: createOutreachDraft(profile, coach) });
  } catch {
    return res.status(500).json({ error: "Unable to create outreach draft." });
  }
});

module.exports = router;
