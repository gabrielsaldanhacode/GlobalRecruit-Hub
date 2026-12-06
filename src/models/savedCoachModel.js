const pool = require("../config/db");

async function listCoachIds(athleteId) {
  const result = await pool.query(
    "SELECT coach_id FROM saved_coaches WHERE athlete_id = $1 ORDER BY saved_at DESC",
    [athleteId]
  );
  return result.rows.map(row => row.coach_id);
}

async function save(athleteId, coachId) {
  const result = await pool.query(
    `INSERT INTO saved_coaches (athlete_id, coach_id)
     VALUES ($1, $2)
     ON CONFLICT (athlete_id, coach_id) DO NOTHING
     RETURNING coach_id`,
    [athleteId, coachId]
  );
  return result.rows.length > 0;
}

async function remove(athleteId, coachId) {
  const result = await pool.query(
    "DELETE FROM saved_coaches WHERE athlete_id = $1 AND coach_id = $2 RETURNING coach_id",
    [athleteId, coachId]
  );
  return result.rows.length > 0;
}

module.exports = { listCoachIds, save, remove };
