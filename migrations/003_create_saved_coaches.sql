CREATE TABLE IF NOT EXISTS saved_coaches (
    athlete_id BIGINT NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    coach_id VARCHAR(80) NOT NULL,
    saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (athlete_id, coach_id)
);

CREATE INDEX IF NOT EXISTS saved_coaches_athlete_id_idx
    ON saved_coaches (athlete_id, saved_at DESC);
