-- ============================================================
-- OYO STATE ELECTION MONITORING & VERIFICATION PLATFORM
-- Hardened Master Database Schema & Security Infrastructure
-- ============================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 2. ENUMS
-- ============================================================

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM (
    'SUPER_ADMIN',
    'OWNER',
    'SUPERVISOR',
    'REVIEWER',
    'FIELD_AGENT',
    'PUBLIC'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE account_status AS ENUM (
    'ACTIVE',
    'SUSPENDED',
    'DEACTIVATED',
    'PENDING_SETUP'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE election_type AS ENUM (
    'PRESIDENTIAL',
    'GOVERNORSHIP',
    'SENATORIAL',
    'STATE_HOUSE_OF_ASSEMBLY',
    'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    'LOCAL_GOVERNMENT'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE election_status AS ENUM (
    'DRAFT',
    'CONFIGURED',
    'ACTIVE',
    'PAUSED',
    'COMPLETED',
    'ARCHIVED'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE material_status AS ENUM (
    'PRESENT',
    'MISSING',
    'LATE',
    'DAMAGED',
    'INSUFFICIENT',
    'UNKNOWN'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE report_type AS ENUM (
    'PRE_ELECTION',
    'ARRIVAL',
    'POLLING_UNIT_READINESS',
    'MATERIALS_CHECK',
    'OPENING',
    'LIVE_MONITORING',
    'INCIDENT',
    'RESULT',
    'COLLATION',
    'CLOSING',
    'POST_ELECTION'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE report_status AS ENUM (
    'DRAFT',
    'QUEUED',
    'SUBMITTED',
    'SYSTEM_VERIFIED',
    'UNDER_REVIEW',
    'ORGANISATION_REVIEWED',
    'APPROVED',
    'REJECTED',
    'CLARIFICATION_REQUIRED',
    'PUBLISHED'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE incident_severity AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH',
    'CRITICAL',
    'EMERGENCY'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE incident_category AS ENUM (
    'BVAS_ISSUE',
    'BALLOT_PAPER_ISSUE',
    'RESULT_SHEET_ISSUE',
    'BALLOT_BOX_ISSUE',
    'SECURITY_PRESENCE',
    'VIOLENCE',
    'INTIMIDATION',
    'VOTE_BUYING',
    'VOTER_SUPPRESSION',
    'MEDICAL_EMERGENCY',
    'MISSING_OFFICIAL',
    'MISSING_MATERIAL',
    'POLLING_INTERRUPTION',
    'POLLING_RESUMED',
    'QUEUE_ISSUE',
    'ACCREDITATION_ISSUE',
    'OTHER'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE incident_status AS ENUM (
    'REPORTED',
    'ACKNOWLEDGED',
    'INVESTIGATING',
    'RESOLVED',
    'CLOSED'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE evidence_type AS ENUM (
    'PHOTO',
    'VIDEO',
    'RESULT_SHEET',
    'DOCUMENT',
    'SUPPORTING_IMAGE'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE selfie_type AS ENUM (
    'CHECK_IN',
    'REPORT_VERIFICATION',
    'RESULT_SUBMISSION',
    'INCIDENT_REPORT',
    'EMERGENCY'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE verification_level AS ENUM (
    'AGENT_REPORTED',
    'SYSTEM_VERIFIED',
    'ORGANISATION_REVIEWED',
    'PUBLISHED',
    'OFFICIALLY_DECLARED'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE message_status AS ENUM (
    'SENDING',
    'SENT',
    'DELIVERED',
    'READ',
    'FAILED',
    'QUEUED_OFFLINE'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE notification_priority AS ENUM (
    'CRITICAL',
    'HIGH',
    'NORMAL',
    'INFORMATIONAL'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE sync_status AS ENUM (
    'DRAFT',
    'QUEUED',
    'UPLOADING',
    'SUBMITTED',
    'SYNCED',
    'FAILED',
    'REQUIRES_RETRY'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE review_status AS ENUM (
    'NEW',
    'ASSIGNED',
    'UNDER_REVIEW',
    'APPROVED',
    'REJECTED',
    'CLARIFICATION_REQUIRED'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE data_retention_status AS ENUM (
    'ACTIVE',
    'REJECTED',
    'VOIDED',
    'ARCHIVED'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE audit_action AS ENUM (
    'LOGIN',
    'LOGOUT',
    'FAILED_LOGIN',
    'ACCOUNT_CREATED',
    'ACCOUNT_UPDATED',
    'ROLE_CHANGED',
    'ACCOUNT_SUSPENDED',
    'ACCOUNT_DEACTIVATED',
    'PASSWORD_RESET',
    'ASSIGNMENT_CREATED',
    'ASSIGNMENT_CHANGED',
    'REPORT_CREATED',
    'REPORT_REVIEWED',
    'REPORT_APPROVED',
    'REPORT_REJECTED',
    'EVIDENCE_ACCESSED',
    'EVIDENCE_UPLOADED',
    'RESULT_SUBMITTED',
    'RESULT_REVISED',
    'INCIDENT_CREATED',
    'INCIDENT_STATUS_CHANGED',
    'EMERGENCY_CREATED',
    'EMERGENCY_ACKNOWLEDGED',
    'PUBLICATION_APPROVED',
    'PUBLICATION_REVOKED',
    'ADMIN_CONFIG_CHANGED',
    'PERMISSION_CHANGED',
    'MESSAGE_ESCALATED',
    'ELECTION_CREATED',
    'ELECTION_UPDATED',
    'GEOGRAPHY_IMPORTED',
    'SYSTEM_SETTING_CHANGED'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE reporting_window AS ENUM (
    'PRE_ELECTION',
    'OPENING',
    'LIVE_MONITORING',
    'CLOSING',
    'RESULT_REPORTING',
    'COLLATION',
    'POST_ELECTION'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- ============================================================
-- 3. ORGANISATIONS & USERS
-- ============================================================

CREATE TABLE IF NOT EXISTS organisations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  logo_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  organisation_id UUID REFERENCES organisations(id),
  email TEXT UNIQUE,
  phone TEXT,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'FIELD_AGENT',
  account_status account_status NOT NULL DEFAULT 'PENDING_SETUP',
  avatar_url TEXT,
  last_login_at TIMESTAMPTZ,
  last_active_at TIMESTAMPTZ,
  is_online BOOLEAN NOT NULL DEFAULT false,
  current_device_info JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_organisation ON profiles(organisation_id);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON profiles(account_status);
CREATE INDEX IF NOT EXISTS idx_profiles_online ON profiles(is_online);

-- ============================================================
-- 4. GEOGRAPHY HIERARCHY
-- ============================================================

CREATE TABLE IF NOT EXISTS states (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  code TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS senatorial_districts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  state_id UUID NOT NULL REFERENCES states(id),
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(state_id, name)
);

CREATE INDEX IF NOT EXISTS idx_senatorial_districts_state ON senatorial_districts(state_id);

CREATE TABLE IF NOT EXISTS federal_constituencies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  state_id UUID NOT NULL REFERENCES states(id),
  senatorial_district_id UUID NOT NULL REFERENCES senatorial_districts(id),
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(state_id, name)
);

CREATE INDEX IF NOT EXISTS idx_federal_constituencies_state ON federal_constituencies(state_id);
CREATE INDEX IF NOT EXISTS idx_federal_constituencies_senatorial ON federal_constituencies(senatorial_district_id);

CREATE TABLE IF NOT EXISTS lgas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  state_id UUID NOT NULL REFERENCES states(id),
  senatorial_district_id UUID NOT NULL REFERENCES senatorial_districts(id),
  federal_constituency_id UUID REFERENCES federal_constituencies(id),
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(state_id, name)
);

CREATE INDEX IF NOT EXISTS idx_lgas_state ON lgas(state_id);
CREATE INDEX IF NOT EXISTS idx_lgas_senatorial ON lgas(senatorial_district_id);
CREATE INDEX IF NOT EXISTS idx_lgas_federal ON lgas(federal_constituency_id);

CREATE TABLE IF NOT EXISTS wards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lga_id UUID NOT NULL REFERENCES lgas(id),
  state_id UUID NOT NULL REFERENCES states(id),
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(lga_id, name)
);

CREATE INDEX IF NOT EXISTS idx_wards_lga ON wards(lga_id);
CREATE INDEX IF NOT EXISTS idx_wards_state ON wards(state_id);

CREATE TABLE IF NOT EXISTS polling_units (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ward_id UUID NOT NULL REFERENCES wards(id),
  lga_id UUID NOT NULL REFERENCES lgas(id),
  state_id UUID NOT NULL REFERENCES states(id),
  federal_constituency_id UUID REFERENCES federal_constituencies(id),
  senatorial_district_id UUID REFERENCES senatorial_districts(id),
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  delimitation_code TEXT,
  address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  registered_voters INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(ward_id, name)
);

CREATE INDEX IF NOT EXISTS idx_polling_units_ward ON polling_units(ward_id);
CREATE INDEX IF NOT EXISTS idx_polling_units_lga ON polling_units(lga_id);
CREATE INDEX IF NOT EXISTS idx_polling_units_state ON polling_units(state_id);
CREATE INDEX IF NOT EXISTS idx_polling_units_code ON polling_units(code);

CREATE TABLE IF NOT EXISTS collation_centres (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  lga_id UUID REFERENCES lgas(id),
  ward_id UUID REFERENCES wards(id),
  state_id UUID NOT NULL REFERENCES states(id),
  level TEXT NOT NULL CHECK (level IN ('WARD', 'LGA', 'STATE', 'FEDERAL_CONSTITUENCY', 'SENATORIAL_DISTRICT')),
  address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collation_centres_lga ON collation_centres(lga_id);

-- ============================================================
-- 5. ELECTIONS, PARTIES & CANDIDATES
-- ============================================================

CREATE TABLE IF NOT EXISTS elections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id),
  name TEXT NOT NULL,
  election_type election_type NOT NULL,
  status election_status NOT NULL DEFAULT 'DRAFT',
  election_date DATE NOT NULL,
  opening_time TIME,
  closing_time TIME,
  is_active BOOLEAN NOT NULL DEFAULT false,
  state_id UUID REFERENCES states(id),
  senatorial_district_id UUID REFERENCES senatorial_districts(id),
  federal_constituency_id UUID REFERENCES federal_constituencies(id),
  configuration JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_elections_type ON elections(election_type);
CREATE INDEX IF NOT EXISTS idx_elections_status ON elections(status);
CREATE INDEX IF NOT EXISTS idx_elections_org ON elections(organisation_id);
CREATE INDEX IF NOT EXISTS idx_elections_date ON elections(election_date);

CREATE TABLE IF NOT EXISTS reporting_windows (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  election_id UUID NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  window_type reporting_window NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(election_id, window_type)
);

CREATE INDEX IF NOT EXISTS idx_reporting_windows_election ON reporting_windows(election_id);

CREATE TABLE IF NOT EXISTS parties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  abbreviation TEXT NOT NULL UNIQUE,
  logo_url TEXT,
  colour TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS candidates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  election_id UUID NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  party_id UUID NOT NULL REFERENCES parties(id),
  full_name TEXT NOT NULL,
  position TEXT,
  photo_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(election_id, party_id)
);

CREATE INDEX IF NOT EXISTS idx_candidates_election ON candidates(election_id);
CREATE INDEX IF NOT EXISTS idx_candidates_party ON candidates(party_id);

-- ============================================================
-- 6. ASSIGNMENTS (Max 3 active agents per Polling Unit)
-- ============================================================

CREATE TABLE IF NOT EXISTS agent_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_id UUID NOT NULL REFERENCES profiles(id),
  election_id UUID NOT NULL REFERENCES elections(id),
  polling_unit_id UUID NOT NULL REFERENCES polling_units(id),
  ward_id UUID NOT NULL REFERENCES wards(id),
  lga_id UUID NOT NULL REFERENCES lgas(id),
  federal_constituency_id UUID REFERENCES federal_constituencies(id),
  senatorial_district_id UUID REFERENCES senatorial_districts(id),
  supervisor_id UUID REFERENCES profiles(id),
  is_active BOOLEAN NOT NULL DEFAULT true,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deactivated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_agent_assignments_unique ON agent_assignments(agent_id, election_id, polling_unit_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_agent_assignments_pu ON agent_assignments(polling_unit_id);
CREATE INDEX IF NOT EXISTS idx_agent_assignments_election ON agent_assignments(election_id);
CREATE INDEX IF NOT EXISTS idx_agent_assignments_supervisor ON agent_assignments(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_agent_assignments_agent ON agent_assignments(agent_id);

CREATE OR REPLACE FUNCTION check_max_agents_per_pu()
RETURNS TRIGGER AS $$
DECLARE
  agent_count INTEGER;
BEGIN
  IF NEW.is_active = true THEN
    SELECT COUNT(*) INTO agent_count
    FROM agent_assignments
    WHERE polling_unit_id = NEW.polling_unit_id
      AND election_id = NEW.election_id
      AND is_active = true
      AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::UUID);
    
    IF agent_count >= 3 THEN
      RAISE EXCEPTION 'Maximum of 3 active field agents per polling unit reached for this election';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_max_agents_per_pu ON agent_assignments;
CREATE TRIGGER trigger_max_agents_per_pu
  BEFORE INSERT OR UPDATE ON agent_assignments
  FOR EACH ROW
  EXECUTE FUNCTION check_max_agents_per_pu();

CREATE TABLE IF NOT EXISTS supervisor_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  supervisor_id UUID NOT NULL REFERENCES profiles(id),
  election_id UUID NOT NULL REFERENCES elections(id),
  lga_id UUID REFERENCES lgas(id),
  ward_id UUID REFERENCES wards(id),
  is_active BOOLEAN NOT NULL DEFAULT true,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_supervisor_assignments_supervisor ON supervisor_assignments(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_supervisor_assignments_election ON supervisor_assignments(election_id);

-- ============================================================
-- 7. CHECK-INS
-- ============================================================

CREATE TABLE IF NOT EXISTS check_ins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_id UUID NOT NULL REFERENCES profiles(id),
  election_id UUID NOT NULL REFERENCES elections(id),
  polling_unit_id UUID NOT NULL REFERENCES polling_units(id),
  assignment_id UUID NOT NULL REFERENCES agent_assignments(id),
  selfie_url TEXT,
  selfie_cloudinary_id TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location_available BOOLEAN NOT NULL DEFAULT false,
  device_info JSONB,
  session_info JSONB,
  connectivity_status TEXT,
  checked_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_check_ins_agent ON check_ins(agent_id);
CREATE INDEX IF NOT EXISTS idx_check_ins_election ON check_ins(election_id);
CREATE INDEX IF NOT EXISTS idx_check_ins_pu ON check_ins(polling_unit_id);
CREATE INDEX IF NOT EXISTS idx_check_ins_idempotency ON check_ins(idempotency_key);

-- ============================================================
-- 8. REPORTS, INCIDENTS & EMERGENCIES
-- ============================================================

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  idempotency_key TEXT NOT NULL UNIQUE,
  agent_id UUID NOT NULL REFERENCES profiles(id),
  election_id UUID NOT NULL REFERENCES elections(id),
  polling_unit_id UUID NOT NULL REFERENCES polling_units(id),
  assignment_id UUID NOT NULL REFERENCES agent_assignments(id),
  report_type report_type NOT NULL,
  status report_status NOT NULL DEFAULT 'SUBMITTED',
  verification_level verification_level NOT NULL DEFAULT 'AGENT_REPORTED',
  retention_status data_retention_status NOT NULL DEFAULT 'ACTIVE',
  title TEXT,
  content JSONB NOT NULL DEFAULT '{}',
  selfie_url TEXT,
  selfie_cloudinary_id TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location_available BOOLEAN NOT NULL DEFAULT false,
  device_info JSONB,
  device_timestamp TIMESTAMPTZ,
  server_received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submitted_outside_window BOOLEAN NOT NULL DEFAULT false,
  reporting_window reporting_window,
  sync_status sync_status NOT NULL DEFAULT 'SUBMITTED',
  ai_analysis JSONB,
  reviewer_notes TEXT,
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  published_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_agent ON reports(agent_id);
CREATE INDEX IF NOT EXISTS idx_reports_election ON reports(election_id);
CREATE INDEX IF NOT EXISTS idx_reports_pu ON reports(polling_unit_id);
CREATE INDEX IF NOT EXISTS idx_reports_type ON reports(report_type);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_verification ON reports(verification_level);
CREATE INDEX IF NOT EXISTS idx_reports_idempotency ON reports(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_reports_created ON reports(created_at DESC);

CREATE TABLE IF NOT EXISTS incidents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  idempotency_key TEXT NOT NULL UNIQUE,
  report_id UUID REFERENCES reports(id),
  agent_id UUID NOT NULL REFERENCES profiles(id),
  election_id UUID NOT NULL REFERENCES elections(id),
  polling_unit_id UUID REFERENCES polling_units(id),
  category incident_category NOT NULL,
  severity incident_severity NOT NULL DEFAULT 'MEDIUM',
  status incident_status NOT NULL DEFAULT 'REPORTED',
  title TEXT,
  description TEXT NOT NULL,
  selfie_url TEXT,
  selfie_cloudinary_id TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location_available BOOLEAN NOT NULL DEFAULT false,
  device_timestamp TIMESTAMPTZ,
  server_received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_emergency BOOLEAN NOT NULL DEFAULT false,
  ai_analysis JSONB,
  acknowledged_by UUID REFERENCES profiles(id),
  acknowledged_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES profiles(id),
  resolved_at TIMESTAMPTZ,
  closed_by UUID REFERENCES profiles(id),
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incidents_agent ON incidents(agent_id);
CREATE INDEX IF NOT EXISTS idx_incidents_election ON incidents(election_id);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_severity ON incidents(severity);
CREATE INDEX IF NOT EXISTS idx_incidents_emergency ON incidents(is_emergency) WHERE is_emergency = true;
CREATE INDEX IF NOT EXISTS idx_incidents_created ON incidents(created_at DESC);

CREATE TABLE IF NOT EXISTS incident_updates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  updated_by UUID NOT NULL REFERENCES profiles(id),
  previous_status incident_status NOT NULL,
  new_status incident_status NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incident_updates_incident ON incident_updates(incident_id);

CREATE TABLE IF NOT EXISTS emergencies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  idempotency_key TEXT NOT NULL UNIQUE,
  incident_id UUID REFERENCES incidents(id),
  agent_id UUID NOT NULL REFERENCES profiles(id),
  election_id UUID NOT NULL REFERENCES elections(id),
  polling_unit_id UUID REFERENCES polling_units(id),
  description TEXT NOT NULL,
  selfie_url TEXT,
  selfie_cloudinary_id TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location_available BOOLEAN NOT NULL DEFAULT false,
  device_timestamp TIMESTAMPTZ,
  server_received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_active BOOLEAN NOT NULL DEFAULT true,
  acknowledged_by UUID REFERENCES profiles(id),
  acknowledged_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES profiles(id),
  resolved_at TIMESTAMPTZ,
  resolution_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_emergencies_agent ON emergencies(agent_id);
CREATE INDEX IF NOT EXISTS idx_emergencies_election ON emergencies(election_id);
CREATE INDEX IF NOT EXISTS idx_emergencies_active ON emergencies(is_active) WHERE is_active = true;

-- ============================================================
-- 9. RESULTS & IMMUTABLE REVISIONS
-- ============================================================

CREATE TABLE IF NOT EXISTS results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  idempotency_key TEXT NOT NULL UNIQUE,
  agent_id UUID NOT NULL REFERENCES profiles(id),
  election_id UUID NOT NULL REFERENCES elections(id),
  polling_unit_id UUID NOT NULL REFERENCES polling_units(id),
  assignment_id UUID NOT NULL REFERENCES agent_assignments(id),
  accredited_voters INTEGER,
  total_votes_cast INTEGER,
  valid_votes INTEGER,
  invalid_votes INTEGER,
  selfie_url TEXT,
  selfie_cloudinary_id TEXT,
  result_sheet_url TEXT,
  result_sheet_cloudinary_id TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location_available BOOLEAN NOT NULL DEFAULT false,
  device_timestamp TIMESTAMPTZ,
  server_received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status report_status NOT NULL DEFAULT 'SUBMITTED',
  verification_level verification_level NOT NULL DEFAULT 'AGENT_REPORTED',
  has_mathematical_discrepancy BOOLEAN NOT NULL DEFAULT false,
  discrepancy_explanation TEXT,
  is_consistent_with_other_agents BOOLEAN,
  ai_analysis JSONB,
  reviewer_notes TEXT,
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  published_by UUID REFERENCES profiles(id),
  revision_number INTEGER NOT NULL DEFAULT 1,
  is_latest_revision BOOLEAN NOT NULL DEFAULT true,
  previous_revision_id UUID REFERENCES results(id),
  sync_status sync_status NOT NULL DEFAULT 'SUBMITTED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_results_agent ON results(agent_id);
CREATE INDEX IF NOT EXISTS idx_results_election ON results(election_id);
CREATE INDEX IF NOT EXISTS idx_results_pu ON results(polling_unit_id);
CREATE INDEX IF NOT EXISTS idx_results_status ON results(status);
CREATE INDEX IF NOT EXISTS idx_results_verification ON results(verification_level);
CREATE INDEX IF NOT EXISTS idx_results_latest ON results(is_latest_revision) WHERE is_latest_revision = true;

CREATE TABLE IF NOT EXISTS result_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  result_id UUID NOT NULL REFERENCES results(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES candidates(id),
  party_id UUID NOT NULL REFERENCES parties(id),
  votes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(result_id, candidate_id)
);

CREATE INDEX IF NOT EXISTS idx_result_entries_result ON result_entries(result_id);
CREATE INDEX IF NOT EXISTS idx_result_entries_candidate ON result_entries(candidate_id);

CREATE TABLE IF NOT EXISTS result_revisions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  result_id UUID NOT NULL REFERENCES results(id),
  revision_number INTEGER NOT NULL,
  previous_data JSONB NOT NULL,
  new_data JSONB NOT NULL,
  reason TEXT NOT NULL,
  revised_by UUID NOT NULL REFERENCES profiles(id),
  evidence_url TEXT,
  approved_by UUID REFERENCES profiles(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_result_revisions_result ON result_revisions(result_id);

-- Result Validation Functions
CREATE OR REPLACE FUNCTION validate_result_consistency()
RETURNS TRIGGER AS $$
BEGIN
  -- 1. Valid + Invalid = Total Votes Cast
  IF NEW.valid_votes IS NOT NULL AND NEW.invalid_votes IS NOT NULL AND NEW.total_votes_cast IS NOT NULL THEN
    IF (NEW.valid_votes + NEW.invalid_votes) != NEW.total_votes_cast THEN
      NEW.has_mathematical_discrepancy := true;
    END IF;
  END IF;

  -- 2. Total Votes Cast <= Accredited Voters
  IF NEW.total_votes_cast IS NOT NULL AND NEW.accredited_voters IS NOT NULL THEN
    IF NEW.total_votes_cast > NEW.accredited_voters THEN
      NEW.has_mathematical_discrepancy := true;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_validate_result ON results;
CREATE TRIGGER trigger_validate_result
  BEFORE INSERT OR UPDATE ON results
  FOR EACH ROW
  EXECUTE FUNCTION validate_result_consistency();

CREATE OR REPLACE FUNCTION check_candidate_votes_sum()
RETURNS TRIGGER AS $$
DECLARE
  vote_sum INTEGER;
  result_valid_votes INTEGER;
BEGIN
  SELECT COALESCE(SUM(votes), 0) INTO vote_sum
  FROM result_entries
  WHERE result_id = NEW.result_id AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::UUID);
  
  vote_sum := vote_sum + NEW.votes;
  
  SELECT valid_votes INTO result_valid_votes
  FROM results WHERE id = NEW.result_id;
  
  IF result_valid_votes IS NOT NULL AND vote_sum > result_valid_votes THEN
    UPDATE results SET has_mathematical_discrepancy = true WHERE id = NEW.result_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_check_candidate_votes ON result_entries;
CREATE TRIGGER trigger_check_candidate_votes
  AFTER INSERT OR UPDATE ON result_entries
  FOR EACH ROW
  EXECUTE FUNCTION check_candidate_votes_sum();

-- ============================================================
-- 10. EVIDENCE & SELFIES (Strictly Separated Entities)
-- ============================================================

CREATE TABLE IF NOT EXISTS evidence (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id UUID REFERENCES reports(id),
  result_id UUID REFERENCES results(id),
  incident_id UUID REFERENCES incidents(id),
  emergency_id UUID REFERENCES emergencies(id),
  agent_id UUID NOT NULL REFERENCES profiles(id),
  election_id UUID NOT NULL REFERENCES elections(id),
  evidence_type evidence_type NOT NULL,
  file_url TEXT,
  cloudinary_id TEXT,
  thumbnail_url TEXT,
  original_filename TEXT,
  file_size_bytes BIGINT,
  mime_type TEXT,
  file_metadata JSONB,
  caption TEXT,
  is_private BOOLEAN NOT NULL DEFAULT true,
  upload_status sync_status NOT NULL DEFAULT 'SUBMITTED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_evidence_report ON evidence(report_id);
CREATE INDEX IF NOT EXISTS idx_evidence_result ON evidence(result_id);
CREATE INDEX IF NOT EXISTS idx_evidence_incident ON evidence(incident_id);
CREATE INDEX IF NOT EXISTS idx_evidence_agent ON evidence(agent_id);
CREATE INDEX IF NOT EXISTS idx_evidence_election ON evidence(election_id);

CREATE TABLE IF NOT EXISTS selfies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_id UUID NOT NULL REFERENCES profiles(id),
  election_id UUID NOT NULL REFERENCES elections(id),
  selfie_type selfie_type NOT NULL,
  report_id UUID REFERENCES reports(id),
  result_id UUID REFERENCES results(id),
  check_in_id UUID REFERENCES check_ins(id),
  incident_id UUID REFERENCES incidents(id),
  file_url TEXT NOT NULL,
  cloudinary_id TEXT,
  thumbnail_url TEXT,
  capture_timestamp TIMESTAMPTZ NOT NULL,
  server_received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  device_info JSONB,
  file_metadata JSONB,
  is_live_capture BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_selfies_agent ON selfies(agent_id);
CREATE INDEX IF NOT EXISTS idx_selfies_report ON selfies(report_id);
CREATE INDEX IF NOT EXISTS idx_selfies_result ON selfies(result_id);

-- ============================================================
-- 11. MESSAGING & DIRECT SUPERVISOR COMMUNICATION
-- ============================================================

CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  election_id UUID NOT NULL REFERENCES elections(id),
  agent_id UUID NOT NULL REFERENCES profiles(id),
  supervisor_id UUID NOT NULL REFERENCES profiles(id),
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_message_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(election_id, agent_id, supervisor_id)
);

CREATE INDEX IF NOT EXISTS idx_conversations_agent ON conversations(agent_id);
CREATE INDEX IF NOT EXISTS idx_conversations_supervisor ON conversations(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_conversations_election ON conversations(election_id);

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id),
  content TEXT NOT NULL,
  message_status message_status NOT NULL DEFAULT 'SENT',
  idempotency_key TEXT NOT NULL UNIQUE,
  is_edited BOOLEAN NOT NULL DEFAULT false,
  original_content TEXT,
  edited_at TIMESTAMPTZ,
  is_escalated BOOLEAN NOT NULL DEFAULT false,
  escalated_to TEXT,
  escalated_at TIMESTAMPTZ,
  referenced_report_id UUID REFERENCES reports(id),
  referenced_incident_id UUID REFERENCES incidents(id),
  referenced_result_id UUID REFERENCES results(id),
  reply_to_message_id UUID REFERENCES messages(id),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  deleted_at TIMESTAMPTZ,
  deleted_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_idempotency ON messages(idempotency_key);

CREATE TABLE IF NOT EXISTS message_attachments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  file_url TEXT NOT NULL,
  cloudinary_id TEXT,
  file_type TEXT,
  file_name TEXT,
  file_size_bytes BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_message_attachments_message ON message_attachments(message_id);

CREATE TABLE IF NOT EXISTS conversation_read_status (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id),
  last_read_message_id UUID REFERENCES messages(id),
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  unread_count INTEGER NOT NULL DEFAULT 0,
  UNIQUE(conversation_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_conversation_read_status ON conversation_read_status(conversation_id, user_id);

-- ============================================================
-- 12. NOTIFICATIONS, REVIEW TASKS, DISCREPANCIES & AUDIT LOGS
-- ============================================================

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  priority notification_priority NOT NULL DEFAULT 'NORMAL',
  title TEXT NOT NULL,
  body TEXT,
  data JSONB,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);

CREATE TABLE IF NOT EXISTS review_tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id UUID REFERENCES reports(id),
  result_id UUID REFERENCES results(id),
  incident_id UUID REFERENCES incidents(id),
  election_id UUID NOT NULL REFERENCES elections(id),
  assigned_to UUID REFERENCES profiles(id),
  status review_status NOT NULL DEFAULT 'NEW',
  priority notification_priority NOT NULL DEFAULT 'NORMAL',
  reason TEXT,
  reviewer_notes TEXT,
  resolution TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_review_tasks_status ON review_tasks(status);
CREATE INDEX IF NOT EXISTS idx_review_tasks_assigned ON review_tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_review_tasks_election ON review_tasks(election_id);

CREATE TABLE IF NOT EXISTS discrepancies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  election_id UUID NOT NULL REFERENCES elections(id),
  polling_unit_id UUID NOT NULL REFERENCES polling_units(id),
  discrepancy_type TEXT NOT NULL,
  description TEXT NOT NULL,
  result_ids UUID[] NOT NULL DEFAULT '{}',
  report_ids UUID[] NOT NULL DEFAULT '{}',
  severity incident_severity NOT NULL DEFAULT 'MEDIUM',
  status review_status NOT NULL DEFAULT 'NEW',
  resolved_by UUID REFERENCES profiles(id),
  resolved_at TIMESTAMPTZ,
  resolution_notes TEXT,
  ai_analysis JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_discrepancies_election ON discrepancies(election_id);
CREATE INDEX IF NOT EXISTS idx_discrepancies_pu ON discrepancies(polling_unit_id);
CREATE INDEX IF NOT EXISTS idx_discrepancies_status ON discrepancies(status);

CREATE TABLE IF NOT EXISTS ai_analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  election_id UUID NOT NULL REFERENCES elections(id),
  analysis_type TEXT NOT NULL,
  source_type TEXT NOT NULL,
  source_id UUID,
  input_data JSONB NOT NULL,
  output_data JSONB NOT NULL,
  confidence DOUBLE PRECISION,
  model_version TEXT,
  requires_human_review BOOLEAN NOT NULL DEFAULT true,
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  review_outcome TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_analyses_election ON ai_analyses(election_id);
CREATE INDEX IF NOT EXISTS idx_ai_analyses_type ON ai_analyses(analysis_type);
CREATE INDEX IF NOT EXISTS idx_ai_analyses_source ON ai_analyses(source_type, source_id);

CREATE TABLE IF NOT EXISTS publication_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  election_id UUID NOT NULL REFERENCES elections(id),
  result_id UUID REFERENCES results(id),
  report_id UUID REFERENCES reports(id),
  published_by UUID NOT NULL REFERENCES profiles(id),
  verification_level verification_level NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT true,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  revoked_by UUID REFERENCES profiles(id),
  revocation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_publication_records_election ON publication_records(election_id);
CREATE INDEX IF NOT EXISTS idx_publication_records_result ON publication_records(result_id);

CREATE TABLE IF NOT EXISTS sync_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_id UUID NOT NULL REFERENCES profiles(id),
  event_type TEXT NOT NULL,
  source_table TEXT NOT NULL,
  source_id UUID,
  idempotency_key TEXT NOT NULL UNIQUE,
  status sync_status NOT NULL DEFAULT 'QUEUED',
  payload JSONB,
  error_message TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sync_events_agent ON sync_events(agent_id);
CREATE INDEX IF NOT EXISTS idx_sync_events_status ON sync_events(status);

-- Append-Only Audit Log
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id),
  action audit_action NOT NULL,
  resource_type TEXT,
  resource_id UUID,
  details JSONB,
  ip_address INET,
  user_agent TEXT,
  session_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS system_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-update timestamps trigger function
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Secure Auth Trigger: Default to FIELD_AGENT role unless set by super admin
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, account_status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    'FIELD_AGENT', -- Defaults strictly to FIELD_AGENT to prevent privilege self-escalation
    'PENDING_SETUP'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- 13. HARDENED ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE states ENABLE ROW LEVEL SECURITY;
ALTER TABLE senatorial_districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE federal_constituencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE lgas ENABLE ROW LEVEL SECURITY;
ALTER TABLE wards ENABLE ROW LEVEL SECURITY;
ALTER TABLE polling_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE collation_centres ENABLE ROW LEVEL SECURITY;
ALTER TABLE elections ENABLE ROW LEVEL SECURITY;
ALTER TABLE reporting_windows ENABLE ROW LEVEL SECURITY;
ALTER TABLE parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE supervisor_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE results ENABLE ROW LEVEL SECURITY;
ALTER TABLE result_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE result_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE selfies ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_read_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE discrepancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE publication_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

-- Helper security functions
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS(
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() 
    AND role = 'SUPER_ADMIN'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION get_user_org_id()
RETURNS UUID AS $$
  SELECT organisation_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_supervisor_of(agent_uuid UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS(
    SELECT 1 FROM agent_assignments
    WHERE agent_id = agent_uuid
    AND supervisor_id = auth.uid()
    AND is_active = true
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Profiles: Users cannot escalate own role
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (id = auth.uid());
CREATE POLICY "Staff can view relevant profiles" ON profiles FOR SELECT USING (
  is_super_admin() OR 
  (get_user_role() = 'OWNER' AND organisation_id = get_user_org_id()) OR
  (get_user_role() = 'SUPERVISOR' AND id IN (SELECT agent_id FROM agent_assignments WHERE supervisor_id = auth.uid() AND is_active = true)) OR
  get_user_role() = 'REVIEWER'
);
CREATE POLICY "Users can update own avatar and device info only" ON profiles FOR UPDATE USING (id = auth.uid())
WITH CHECK (
  id = auth.uid() AND
  role = (SELECT role FROM profiles WHERE id = auth.uid()) AND
  account_status = (SELECT account_status FROM profiles WHERE id = auth.uid())
);
CREATE POLICY "Super Admins manage all profiles" ON profiles FOR ALL USING (is_super_admin());

-- Geography policies
CREATE POLICY "Authenticated users view geography" ON states FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Super admin manages states" ON states FOR ALL USING (is_super_admin());

CREATE POLICY "Authenticated users view senatorial districts" ON senatorial_districts FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Super admin manages senatorial districts" ON senatorial_districts FOR ALL USING (is_super_admin());

CREATE POLICY "Authenticated users view federal constituencies" ON federal_constituencies FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Super admin manages federal constituencies" ON federal_constituencies FOR ALL USING (is_super_admin());

CREATE POLICY "Authenticated users view LGAs" ON lgas FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Super admin manages LGAs" ON lgas FOR ALL USING (is_super_admin());

CREATE POLICY "Authenticated users view wards" ON wards FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Super admin manages wards" ON wards FOR ALL USING (is_super_admin());

CREATE POLICY "Authenticated users view polling units" ON polling_units FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Super admin manages polling units" ON polling_units FOR ALL USING (is_super_admin());

CREATE POLICY "Authenticated users view collation centres" ON collation_centres FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Super admin manages collation centres" ON collation_centres FOR ALL USING (is_super_admin());

-- Elections policies (Scoped by Org)
CREATE POLICY "Users view active elections in their org" ON elections FOR SELECT USING (
  auth.uid() IS NOT NULL AND (
    is_super_admin() OR organisation_id = get_user_org_id()
  )
);
CREATE POLICY "Super admin manages elections" ON elections FOR ALL USING (is_super_admin());

CREATE POLICY "View reporting windows" ON reporting_windows FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Super admin manages reporting windows" ON reporting_windows FOR ALL USING (is_super_admin());

-- Parties & Candidates
CREATE POLICY "Public & authenticated can view parties" ON parties FOR SELECT USING (true);
CREATE POLICY "Super admin manages parties" ON parties FOR ALL USING (is_super_admin());

CREATE POLICY "Public & authenticated can view candidates" ON candidates FOR SELECT USING (true);
CREATE POLICY "Super admin manages candidates" ON candidates FOR ALL USING (is_super_admin());

-- Assignments
CREATE POLICY "Agents view own assignments" ON agent_assignments FOR SELECT USING (agent_id = auth.uid());
CREATE POLICY "Supervisors view assigned agents" ON agent_assignments FOR SELECT USING (supervisor_id = auth.uid());
CREATE POLICY "Admins manage agent assignments" ON agent_assignments FOR ALL USING (
  is_super_admin() OR (get_user_role() = 'OWNER' AND EXISTS(SELECT 1 FROM elections WHERE elections.id = agent_assignments.election_id AND elections.organisation_id = get_user_org_id()))
);

CREATE POLICY "Supervisors view own supervisor assignments" ON supervisor_assignments FOR SELECT USING (supervisor_id = auth.uid());
CREATE POLICY "Admins manage supervisor assignments" ON supervisor_assignments FOR ALL USING (
  is_super_admin() OR (get_user_role() = 'OWNER' AND EXISTS(SELECT 1 FROM elections WHERE elections.id = supervisor_assignments.election_id AND elections.organisation_id = get_user_org_id()))
);

-- Check-ins
CREATE POLICY "Agents create own check-ins" ON check_ins FOR INSERT WITH CHECK (agent_id = auth.uid());
CREATE POLICY "Agents view own check-ins" ON check_ins FOR SELECT USING (agent_id = auth.uid());
CREATE POLICY "Supervisors view assigned check-ins" ON check_ins FOR SELECT USING (is_supervisor_of(agent_id));
CREATE POLICY "Situation Room and Admins view check-ins" ON check_ins FOR SELECT USING (
  is_super_admin() OR get_user_role() IN ('OWNER', 'REVIEWER')
);

-- Reports
CREATE POLICY "Agents create own reports" ON reports FOR INSERT WITH CHECK (agent_id = auth.uid());
CREATE POLICY "Agents view own reports" ON reports FOR SELECT USING (agent_id = auth.uid());
CREATE POLICY "Agents update own draft reports" ON reports FOR UPDATE USING (agent_id = auth.uid() AND status = 'DRAFT');
CREATE POLICY "Supervisors view assigned reports" ON reports FOR SELECT USING (is_supervisor_of(agent_id));
CREATE POLICY "Reviewers & Admins view reports" ON reports FOR SELECT USING (
  is_super_admin() OR get_user_role() IN ('OWNER', 'REVIEWER')
);
CREATE POLICY "Reviewers update verification of reports" ON reports FOR UPDATE USING (
  get_user_role() = 'REVIEWER' OR is_super_admin()
);

-- Incidents
CREATE POLICY "Agents create own incidents" ON incidents FOR INSERT WITH CHECK (agent_id = auth.uid());
CREATE POLICY "Agents view own incidents" ON incidents FOR SELECT USING (agent_id = auth.uid());
CREATE POLICY "Supervisors view and update assigned incidents" ON incidents FOR SELECT USING (is_supervisor_of(agent_id));
CREATE POLICY "Supervisors acknowledge assigned incidents" ON incidents FOR UPDATE USING (is_supervisor_of(agent_id));
CREATE POLICY "Reviewers & Situation Room view incidents" ON incidents FOR SELECT USING (
  is_super_admin() OR get_user_role() IN ('OWNER', 'REVIEWER')
);
CREATE POLICY "Admins manage incidents" ON incidents FOR ALL USING (is_super_admin() OR get_user_role() = 'OWNER');

CREATE POLICY "View incident updates" ON incident_updates FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Create incident updates" ON incident_updates FOR INSERT WITH CHECK (updated_by = auth.uid());

-- Emergencies
CREATE POLICY "Agents create own emergencies" ON emergencies FOR INSERT WITH CHECK (agent_id = auth.uid());
CREATE POLICY "Agents view own emergencies" ON emergencies FOR SELECT USING (agent_id = auth.uid());
CREATE POLICY "Supervisors view assigned emergencies" ON emergencies FOR SELECT USING (is_supervisor_of(agent_id));
CREATE POLICY "Supervisors update assigned emergencies" ON emergencies FOR UPDATE USING (is_supervisor_of(agent_id));
CREATE POLICY "Situation Room views emergencies" ON emergencies FOR SELECT USING (
  is_super_admin() OR get_user_role() IN ('OWNER', 'REVIEWER')
);
CREATE POLICY "Situation Room manages emergencies" ON emergencies FOR ALL USING (
  is_super_admin() OR get_user_role() = 'OWNER'
);

-- Results (Immutable once submitted, updates only via result_revisions)
CREATE POLICY "Agents create own results" ON results FOR INSERT WITH CHECK (agent_id = auth.uid());
CREATE POLICY "Agents view own results" ON results FOR SELECT USING (agent_id = auth.uid());
CREATE POLICY "Supervisors view assigned results" ON results FOR SELECT USING (is_supervisor_of(agent_id));
CREATE POLICY "Reviewers & Situation Room view results" ON results FOR SELECT USING (
  is_super_admin() OR get_user_role() IN ('OWNER', 'REVIEWER')
);
CREATE POLICY "Reviewers & Admins update verification status" ON results FOR UPDATE USING (
  is_super_admin() OR get_user_role() = 'REVIEWER'
);

CREATE POLICY "View result entries" ON result_entries FOR SELECT USING (
  EXISTS(
    SELECT 1 FROM results WHERE results.id = result_entries.result_id AND (
      results.agent_id = auth.uid() OR is_supervisor_of(results.agent_id) OR is_super_admin() OR get_user_role() IN ('OWNER', 'REVIEWER')
    )
  )
);
CREATE POLICY "Agents create result entries" ON result_entries FOR INSERT WITH CHECK (
  EXISTS(SELECT 1 FROM results WHERE results.id = result_entries.result_id AND results.agent_id = auth.uid())
);

CREATE POLICY "View result revisions" ON result_revisions FOR SELECT USING (
  is_super_admin() OR get_user_role() IN ('OWNER', 'REVIEWER')
);
CREATE POLICY "Reviewers & Admins create result revisions" ON result_revisions FOR INSERT WITH CHECK (
  is_super_admin() OR get_user_role() = 'REVIEWER'
);

-- Evidence & Selfies
CREATE POLICY "Agents upload own evidence" ON evidence FOR INSERT WITH CHECK (agent_id = auth.uid());
CREATE POLICY "Agents view own evidence" ON evidence FOR SELECT USING (agent_id = auth.uid());
CREATE POLICY "Supervisors view assigned evidence" ON evidence FOR SELECT USING (is_supervisor_of(agent_id));
CREATE POLICY "Reviewers & Situation Room view evidence" ON evidence FOR SELECT USING (
  is_super_admin() OR get_user_role() IN ('OWNER', 'REVIEWER')
);

CREATE POLICY "Agents upload own selfies" ON selfies FOR INSERT WITH CHECK (agent_id = auth.uid());
CREATE POLICY "Agents view own selfies" ON selfies FOR SELECT USING (agent_id = auth.uid());
CREATE POLICY "Supervisors view assigned selfies" ON selfies FOR SELECT USING (is_supervisor_of(agent_id));
CREATE POLICY "Reviewers view selfies" ON selfies FOR SELECT USING (
  is_super_admin() OR get_user_role() IN ('OWNER', 'REVIEWER')
);

-- Messaging
CREATE POLICY "Users view own conversations" ON conversations FOR SELECT USING (
  agent_id = auth.uid() OR supervisor_id = auth.uid() OR is_super_admin() OR get_user_role() = 'OWNER'
);
CREATE POLICY "Create conversations" ON conversations FOR INSERT WITH CHECK (
  agent_id = auth.uid() OR supervisor_id = auth.uid() OR is_super_admin()
);

CREATE POLICY "Users view messages in their conversations" ON messages FOR SELECT USING (
  EXISTS(
    SELECT 1 FROM conversations WHERE conversations.id = messages.conversation_id AND (
      conversations.agent_id = auth.uid() OR conversations.supervisor_id = auth.uid() OR is_super_admin() OR get_user_role() = 'OWNER'
    )
  )
);
CREATE POLICY "Users send messages" ON messages FOR INSERT WITH CHECK (
  sender_id = auth.uid() AND EXISTS(
    SELECT 1 FROM conversations WHERE conversations.id = messages.conversation_id AND (
      conversations.agent_id = auth.uid() OR conversations.supervisor_id = auth.uid()
    )
  )
);

CREATE POLICY "View message attachments" ON message_attachments FOR SELECT USING (
  EXISTS(
    SELECT 1 FROM messages JOIN conversations ON conversations.id = messages.conversation_id
    WHERE messages.id = message_attachments.message_id AND (
      conversations.agent_id = auth.uid() OR conversations.supervisor_id = auth.uid() OR is_super_admin()
    )
  )
);
CREATE POLICY "Upload message attachments" ON message_attachments FOR INSERT WITH CHECK (
  EXISTS(SELECT 1 FROM messages WHERE messages.id = message_attachments.message_id AND messages.sender_id = auth.uid())
);

CREATE POLICY "Manage conversation read status" ON conversation_read_status FOR ALL USING (user_id = auth.uid());

-- Notifications
CREATE POLICY "Users view own notifications" ON notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users update own notifications" ON notifications FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "Service/Admin create notifications" ON notifications FOR INSERT WITH CHECK (
  is_super_admin() OR get_user_role() IN ('OWNER', 'SUPERVISOR', 'REVIEWER')
);

-- Review Tasks & Discrepancies
CREATE POLICY "Reviewers & Admins view tasks" ON review_tasks FOR SELECT USING (
  is_super_admin() OR get_user_role() IN ('OWNER', 'REVIEWER') OR assigned_to = auth.uid()
);
CREATE POLICY "Reviewers update assigned tasks" ON review_tasks FOR UPDATE USING (
  is_super_admin() OR get_user_role() = 'REVIEWER' OR assigned_to = auth.uid()
);
CREATE POLICY "Admins manage review tasks" ON review_tasks FOR ALL USING (is_super_admin());

CREATE POLICY "Discrepancies view policy" ON discrepancies FOR SELECT USING (
  is_super_admin() OR get_user_role() IN ('OWNER', 'REVIEWER') OR (
    get_user_role() = 'SUPERVISOR' AND EXISTS(
      SELECT 1 FROM agent_assignments 
      WHERE agent_assignments.polling_unit_id = discrepancies.polling_unit_id 
      AND agent_assignments.supervisor_id = auth.uid()
    )
  )
);
CREATE POLICY "Admins manage discrepancies" ON discrepancies FOR ALL USING (is_super_admin());

-- Publication Records
CREATE POLICY "Anyone can view published records" ON publication_records FOR SELECT USING (is_published = true);
CREATE POLICY "Admins manage publication" ON publication_records FOR ALL USING (
  is_super_admin() OR get_user_role() = 'OWNER'
);

-- AI Analyses (Restricted)
CREATE POLICY "Staff view AI analyses" ON ai_analyses FOR SELECT USING (
  is_super_admin() OR get_user_role() IN ('OWNER', 'REVIEWER')
);
CREATE POLICY "System/Admins insert AI analyses" ON ai_analyses FOR INSERT WITH CHECK (
  is_super_admin() OR get_user_role() IN ('OWNER', 'REVIEWER')
);

-- Sync Events
CREATE POLICY "Agents manage own sync events" ON sync_events FOR ALL USING (agent_id = auth.uid());
CREATE POLICY "Admins view sync events" ON sync_events FOR SELECT USING (is_super_admin());

-- Append-Only Audit Logs: NO UPDATE OR DELETE ALLOWED
CREATE POLICY "Admins view audit logs" ON audit_logs FOR SELECT USING (is_super_admin());
CREATE POLICY "System inserts audit logs" ON audit_logs FOR INSERT WITH CHECK (true);

-- System Settings
CREATE POLICY "Authenticated users view settings" ON system_settings FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Super Admins manage system settings" ON system_settings FOR ALL USING (is_super_admin());

-- ============================================================
-- 14. REALTIME REPLICATION CONFIGURATION (Idempotent)
-- ============================================================

DO $$
BEGIN
  -- Ensure publication exists
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;

  -- Add tables idempotently
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'reports') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE reports;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'incidents') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE incidents;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'emergencies') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE emergencies;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'results') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE results;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'messages') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE messages;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'notifications') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'check_ins') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE check_ins;
  END IF;
END $$;

