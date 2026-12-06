const express = require("express");
const coaches = require("../data/coaches");
const savedCoachModel = require("../models/savedCoachModel");
const outreachLogModel = require("../models/outreachLogModel");

const router = express.Router();
const coachById = new Map(coaches.map(coach => [coach.id, coach]));
const channels = new Set(["email", "phone", "other"]);
const statuses = new Set(["planned", "sent", "replied"]);

router.use((req, res, next) => {
  if (!req.session.athleteId) return res.status(401).json({ error: "Authentication required." });
  return next();
});

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validateOutreach(body, { requireCoach = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "Provide valid outreach details." };
  if (requireCoach && (!coachById.has(body.coachId))) {
    return { error: "Choose a coach from your saved list." };
  }
  if (!validDate(body.outreachDate)) return { error: "Choose a valid outreach date." };
  if (!channels.has(body.channel)) return { error: "Choose email, phone, or other as the contact channel." };
  if (!statuses.has(body.status)) return { error: "Choose Planned, Sent, or Replied as the status." };
  return {
    outreach: {
      coach_id: body.coachId,
      outreach_date: body.outreachDate,
      channel: body.channel,
      status: body.status
    }
  };
}

function withCoach(record) {
  const coach = coachById.get(record.coach_id);
  if (!coach) return null;
  return {
    id: record.id,
    outreach_date: record.outreach_date,
    channel: record.channel,
    status: record.status,
    created_at: record.created_at,
    updated_at: record.updated_at,
    coach
  };
}

router.get("/", async (req, res) => {
  try {
    const records = await outreachLogModel.listByAthleteId(req.session.athleteId);
    return res.json({ outreach: records.map(withCoach).filter(Boolean) });
  } catch {
    return res.status(500).json({ error: "Unable to load outreach records." });
  }
});

router.post("/", async (req, res) => {
  const validation = validateOutreach(req.body, { requireCoach: true });
  if (validation.error) return res.status(400).json({ error: validation.error });

  try {
    const savedCoachIds = await savedCoachModel.listCoachIds(req.session.athleteId);
    if (!savedCoachIds.includes(validation.outreach.coach_id)) {
      return res.status(403).json({ error: "Save this coach before logging outreach." });
    }
    const record = await outreachLogModel.create(req.session.athleteId, validation.outreach);
    return res.status(201).json({ outreach: withCoach(record) });
  } catch {
    return res.status(500).json({ error: "Unable to save outreach record." });
  }
});

router.patch("/:id", async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(404).json({ error: "Outreach record not found." });
  const validation = validateOutreach(req.body);
  if (validation.error) return res.status(400).json({ error: validation.error });

  try {
    const record = await outreachLogModel.update(req.session.athleteId, req.params.id, validation.outreach);
    if (!record) return res.status(404).json({ error: "Outreach record not found." });
    return res.json({ outreach: withCoach(record) });
  } catch {
    return res.status(500).json({ error: "Unable to update outreach record." });
  }
});

module.exports = router;
