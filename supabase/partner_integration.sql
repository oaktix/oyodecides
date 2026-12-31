-- Partner integration. Run once in the Supabase SQL editor; it is safe to run again.
--
-- partner_sync has one row per result. A trigger raises its version in the same transaction that
-- changes the result, so no change can be missed. A row is waiting to be sent while
-- delivered_version is lower than version. Versions survive deletion, so they never go back.

CREATE SEQUENCE IF NOT EXISTS partner_change_seq;

CREATE TABLE IF NOT EXISTS partner_sync (
  key               TEXT PRIMARY KEY,
  version           INTEGER NOT NULL DEFAULT 1,
  change_id         BIGINT NOT NULL DEFAULT nextval('partner_change_seq'),
  deleted           BOOLEAN NOT NULL DEFAULT FALSE,
  delivered_version INTEGER NOT NULL DEFAULT 0,
  attempts          INTEGER NOT NULL DEFAULT 0,
  next_attempt_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_error        TEXT,
  changed_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS partner_sync_waiting_idx ON partner_sync (next_attempt_at) WHERE delivered_version < version;
CREATE INDEX IF NOT EXISTS partner_sync_change_idx ON partner_sync (change_id);

-- Everything the partner sent. submission_id makes a repeated request harmless.
CREATE TABLE IF NOT EXISTS partner_submissions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id   TEXT NOT NULL UNIQUE,
  request_hash    TEXT NOT NULL,
  result_key      TEXT NOT NULL,
  election_id     TEXT NOT NULL,
  polling_unit_id TEXT NOT NULL,
  training        BOOLEAN NOT NULL,
  base_version    INTEGER NOT NULL DEFAULT 0,
  figures         JSONB NOT NULL,
  ec8a_url        TEXT,
  outcome         TEXT CHECK (outcome IN ('RECEIVED', 'INPUTTER_REVIEW', 'UNCHANGED')),
  decision        TEXT CHECK (decision IN ('PENDING', 'ACCEPTED', 'DECLINED', 'SUPERSEDED')),
  decided_by      TEXT,
  decided_at      TIMESTAMPTZ,
  decision_note   TEXT,
  received_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Only the latest change to a result waits for a reviewer
CREATE UNIQUE INDEX IF NOT EXISTS partner_submissions_pending_idx ON partner_submissions (result_key) WHERE decision = 'PENDING';

CREATE TABLE IF NOT EXISTS partner_transmissions (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  direction   TEXT NOT NULL CHECK (direction IN ('IN', 'OUT')),
  reference   TEXT NOT NULL,
  version     INTEGER,
  http_status INTEGER,
  detail      TEXT
);

-- ─── Queue every change to a result ──────────────────────────────────────────

CREATE OR REPLACE FUNCTION partner_result_facts(v JSONB) RETURNS JSONB
LANGUAGE sql IMMUTABLE AS $$
  SELECT jsonb_build_array(
    v->'id', v->'accredited_voters', v->'invalid_votes', v->'status', v->'verification_level', v->'result_sheet_url', v->'source',
    (SELECT jsonb_object_agg(e->>'party_id', e->'votes')
     FROM jsonb_array_elements(CASE WHEN jsonb_typeof(v->'entries') = 'array' THEN v->'entries' ELSE '[]'::jsonb END) e
     WHERE e->>'party_id' IS NOT NULL)
  );
$$;

CREATE OR REPLACE FUNCTION partner_touch(result_key TEXT, is_deleted BOOLEAN DEFAULT FALSE) RETURNS INTEGER
LANGUAGE sql SET search_path = public AS $$
  INSERT INTO partner_sync AS s (key, deleted) VALUES (result_key, is_deleted)
  ON CONFLICT (key) DO UPDATE SET
    version = s.version + 1, change_id = nextval('partner_change_seq'), deleted = is_deleted,
    attempts = 0, next_attempt_at = now(), last_error = NULL, changed_at = now()
  RETURNING version;
$$;

CREATE OR REPLACE FUNCTION partner_queue_result() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  result_key TEXT := CASE WHEN TG_OP = 'DELETE' THEN OLD.key ELSE NEW.key END;
BEGIN
  IF result_key !~ '^result:[LT]:(elec-president-2027|elec-oyo-gov-2027):' THEN RETURN NULL; END IF;
  IF TG_OP = 'UPDATE' AND partner_result_facts(OLD.value) IS NOT DISTINCT FROM partner_result_facts(NEW.value) THEN
    RETURN NULL;
  END IF;
  PERFORM partner_touch(result_key, TG_OP = 'DELETE');
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS partner_queue_result ON system_settings;
CREATE TRIGGER partner_queue_result AFTER INSERT OR UPDATE OR DELETE ON system_settings
  FOR EACH ROW EXECUTE FUNCTION partner_queue_result();

-- Queues every result of an election again, when it moves between training and official results.
CREATE OR REPLACE FUNCTION partner_requeue(election TEXT) RETURNS VOID
LANGUAGE sql SET search_path = public AS $$
  UPDATE partner_sync SET
    version = version + 1, change_id = nextval('partner_change_seq'),
    attempts = 0, next_attempt_at = now(), last_error = NULL, changed_at = now()
  WHERE split_part(key, ':', 3) = election;
$$;

-- Takes waiting rows for one sender. The lease stops two senders taking the same row.
CREATE OR REPLACE FUNCTION partner_claim(batch INTEGER) RETURNS SETOF partner_sync
LANGUAGE sql SET search_path = public AS $$
  UPDATE partner_sync SET next_attempt_at = now() + interval '90 seconds'
  WHERE key IN (
    SELECT key FROM partner_sync
    WHERE delivered_version < version AND next_attempt_at <= now()
    ORDER BY change_id LIMIT batch FOR UPDATE SKIP LOCKED
  )
  RETURNING *;
$$;

-- Records the outcome of one attempt. If the result changed meanwhile, it stays due at once.
CREATE OR REPLACE FUNCTION partner_settle(result_key TEXT, sent_version INTEGER, error TEXT) RETURNS VOID
LANGUAGE sql SET search_path = public AS $$
  UPDATE partner_sync SET
    delivered_version = CASE WHEN error IS NULL THEN greatest(delivered_version, sent_version) ELSE delivered_version END,
    attempts = CASE WHEN error IS NULL OR version > sent_version THEN 0 ELSE attempts + 1 END,
    next_attempt_at = CASE
      WHEN error IS NULL OR version > sent_version THEN now()
      ELSE now() + least(interval '30 minutes', interval '30 seconds' * power(2, least(attempts, 6))) END,
    last_error = error
  WHERE key = result_key;
$$;

-- ─── Only the server (service role) can use any of this ──────────────────────

ALTER TABLE partner_sync ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_transmissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON partner_sync, partner_submissions, partner_transmissions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON partner_sync, partner_submissions, partner_transmissions TO service_role;
GRANT USAGE ON SEQUENCE partner_change_seq TO service_role;
REVOKE ALL ON FUNCTION partner_touch(TEXT, BOOLEAN), partner_claim(INTEGER), partner_settle(TEXT, INTEGER, TEXT), partner_queue_result(),
  partner_requeue(TEXT)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION partner_touch(TEXT, BOOLEAN), partner_claim(INTEGER), partner_settle(TEXT, INTEGER, TEXT),
  partner_requeue(TEXT) TO service_role;

-- ─── New parties and the presidential election ───────────────────────────────
-- The app also has these built in, so a difference in these tables does not stop the rest.

DO $$
BEGIN
  INSERT INTO parties (id, name, abbreviation, colour, is_active) VALUES
    ('party-bp', 'Boot Party', 'BP', '#be185d', TRUE),
    ('party-dla', 'Democratic Leadership Alliance', 'DLA', '#4d7c0f', TRUE)
  ON CONFLICT DO NOTHING;
  UPDATE parties SET name = 'Nigeria Democratic Congress' WHERE abbreviation = 'NDC';
  INSERT INTO elections (id, name, election_type, scope, election_date, status, is_active, total_eligible_pus)
  VALUES ('elec-president-2027', 'Presidential Election 2027 (Oyo State votes)', 'PRESIDENTIAL', 'Statewide (33 LGAs)',
          'Saturday, 16 January 2027', 'ACTIVE', TRUE, 6390)
  ON CONFLICT DO NOTHING;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Parties and elections were not updated: %', SQLERRM;
END $$;
