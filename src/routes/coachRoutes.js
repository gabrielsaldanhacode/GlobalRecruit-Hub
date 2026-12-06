const express = require("express");
const coaches = require("../data/coaches");

const router = express.Router();

function normalize(value) {
  return value.trim().toLocaleLowerCase();
}

function filterCoaches({ q = "", sport = "", state = "", division = "" } = {}) {
  const searchTerm = normalize(q);
  const selectedSport = normalize(sport);
  const selectedState = normalize(state);
  const selectedDivision = normalize(division);

  return coaches.filter(coach => {
    const searchableText = `${coach.name} ${coach.college}`.toLocaleLowerCase();
    const coachDivision = (coach.division || "Unknown").toLocaleLowerCase();

    return (
      (!searchTerm || searchableText.includes(searchTerm)) &&
      (!selectedSport || coach.sport.toLocaleLowerCase() === selectedSport) &&
      (!selectedState || coach.state.toLocaleLowerCase() === selectedState) &&
      (!selectedDivision || coachDivision === selectedDivision)
    );
  });
}

function searchCoaches(query = "") {
  return filterCoaches({ q: query });
}

function validQuery(req, res) {
  const limits = {
    q: 100,
    sport: 60,
    state: 60,
    division: 60
  };

  for (const [field, limit] of Object.entries(limits)) {
    const value = req.query[field];

    if (typeof value !== "undefined" && (typeof value !== "string" || value.length > limit)) {
      res.status(400).json({ error: `${field} must be a string with at most ${limit} characters.` });
      return false;
    }
  }

  return true;
}

router.get("/", (req, res) => {
  if (!validQuery(req, res)) return;

  return res.json({ coaches: filterCoaches(req.query) });
});

module.exports = router;
module.exports.filterCoaches = filterCoaches;
module.exports.searchCoaches = searchCoaches;
