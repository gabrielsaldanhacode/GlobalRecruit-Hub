const pool = require("../config/db");

const COLUMNS = "id, athlete_id, coach_id, outreach_date, channel, status, created_at, updated_at";

async function listByAthleteId(athleteId) {
  const result = await pool.query(
    `SELECT ${COLUMNS} FROM outreach_log
     WHERE athlete_id = $1
     ORDER BY outreach_date DESC, id DESC`,
    [athleteId]
  );
  return result.rows;
}

async function create(athleteId, outreach) {
  const result = await pool.query(
    `INSERT INTO outreach_log (athlete_id, coach_id, outreach_date, channel, status)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${COLUMNS}`,
    [athleteId, outreach.coach_id, outreach.outreach_date, outreach.channel, outreach.status]
  );
  return result.rows[0];
}

async function update(athleteId, id, outreach) {
  const result = await pool.query(
    `UPDATE outreach_log
     SET outreach_date = $3, channel = $4, status = $5, updated_at = NOW()
     WHERE athlete_id = $1 AND id = $2
     RETURNING ${COLUMNS}`,
    [athleteId, id, outreach.outreach_date, outreach.channel, outreach.status]
  );
  return result.rows[0] || null;
}

module.exports = { listByAthleteId, create, update };
