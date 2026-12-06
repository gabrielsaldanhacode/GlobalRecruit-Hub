CREATE TABLE IF NOT EXISTS outreach_log (
    id BIGSERIAL PRIMARY KEY,
    athlete_id BIGINT NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    coach_id VARCHAR(80) NOT NULL,
    outreach_date DATE NOT NULL,
    channel VARCHAR(20) NOT NULL CHECK (channel IN ('email', 'phone', 'other')),
    status VARCHAR(20) NOT NULL CHECK (status IN ('planned', 'sent', 'replied')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS outreach_log_athlete_id_idx
    ON outreach_log (athlete_id, outreach_date DESC, id DESC);
