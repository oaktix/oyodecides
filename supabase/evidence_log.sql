-- Append-only evidence log. Run once in the Supabase SQL editor; it is safe to run again.
--
-- Every submission, correction, review and original photo is added here as a new row. Rows
-- cannot be changed or deleted, and each row's hash covers the row before it, so a change made
-- by someone who bypasses these rules shows up in: SELECT * FROM verify_evidence_log();

CREATE TABLE IF NOT EXISTS evidence_log (
  id          BIGINT PRIMARY KEY,
  recorded_at TIMESTAMPTZ NOT NULL,
  event       TEXT NOT NULL,
  subject     TEXT NOT NULL,
  actor       JSONB,
  payload     JSONB NOT NULL,
  prev_hash   TEXT NOT NULL,
  hash        TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS evidence_log_subject_idx ON evidence_log (subject, id);

CREATE OR REPLACE FUNCTION evidence_log_hash(r evidence_log) RETURNS TEXT
LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT encode(sha256(convert_to(
    jsonb_build_array(r.prev_hash, r.id, extract(epoch FROM r.recorded_at), r.event, r.subject, r.actor, r.payload)::text,
    'UTF8')), 'hex');
$$;

CREATE OR REPLACE FUNCTION evidence_log_append() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  last_id BIGINT;
  last_hash TEXT;
BEGIN
  PERFORM pg_advisory_xact_lock(727274);  -- one at a time, so the chain never forks
  SELECT id, hash INTO last_id, last_hash FROM evidence_log ORDER BY id DESC LIMIT 1;
  NEW.id := coalesce(last_id, 0) + 1;
  NEW.recorded_at := clock_timestamp();
  NEW.prev_hash := coalesce(last_hash, '');
  NEW.hash := evidence_log_hash(NEW);
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION evidence_log_refuse() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'evidence_log is append-only';
END $$;

DROP TRIGGER IF EXISTS evidence_log_append ON evidence_log;
CREATE TRIGGER evidence_log_append BEFORE INSERT ON evidence_log
  FOR EACH ROW EXECUTE FUNCTION evidence_log_append();
DROP TRIGGER IF EXISTS evidence_log_no_change ON evidence_log;
CREATE TRIGGER evidence_log_no_change BEFORE UPDATE OR DELETE ON evidence_log
  FOR EACH ROW EXECUTE FUNCTION evidence_log_refuse();
DROP TRIGGER IF EXISTS evidence_log_no_truncate ON evidence_log;
CREATE TRIGGER evidence_log_no_truncate BEFORE TRUNCATE ON evidence_log
  FOR EACH STATEMENT EXECUTE FUNCTION evidence_log_refuse();

-- Returns the rows that do not match their hash or the row before them. No rows means intact.
CREATE OR REPLACE FUNCTION verify_evidence_log() RETURNS TABLE (bad_id BIGINT)
LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT c.id FROM (
    SELECT e.id, e.hash, e.prev_hash, evidence_log_hash(e) AS expected,
           coalesce(lag(e.hash) OVER (ORDER BY e.id), '') AS before,
           coalesce(lag(e.id) OVER (ORDER BY e.id), 0) AS before_id
    FROM evidence_log e
  ) c
  WHERE c.hash <> c.expected OR c.prev_hash <> c.before OR c.id <> c.before_id + 1
  ORDER BY c.id;
$$;

-- Only the server (service role) can read or add rows
ALTER TABLE evidence_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON evidence_log FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT ON evidence_log TO service_role;
REVOKE ALL ON FUNCTION verify_evidence_log() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION verify_evidence_log() TO service_role;
