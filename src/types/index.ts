import type { ResultEvidence } from '@/lib/evidence/types';

// ============================================================
// OYO ELECTION MONITOR — Type Definitions
// ============================================================

// === Enums ===

export type UserRole = 
  | 'SUPER_ADMIN'
  | 'OWNER'
  | 'SUPERVISOR'
  | 'REVIEWER'
  | 'FIELD_AGENT'
  | 'PUBLIC';

export interface DemoAccount {
  id: string;
  role: UserRole;
  name: string;
  title: string;
  email: string;
  password?: string;
  phone: string;
  jurisdiction: string;
  avatarInitials?: string;
  deviceInfo?: string;
  allowedCapabilities?: string[];
  restrictedCapabilities?: string[];
  primaryTab?: string;
  accessibleTabs?: string[];
  assigned_lga_id?: string;
  assigned_lga_ids?: string[];
  assigned_ward_id?: string | null;
  assigned_polling_unit_id?: string | null;
  assigned_election_ids?: string[];
  account_status?: AccountStatus;
  full_name?: string;
  avatar_url?: string | null;
  organisation_id?: string;
  created_at?: string;
  updated_at?: string;
  is_online?: boolean;
  // PU Agent telemetry exposed to reviewers on the agent management page
  battery_percentage?: number | null;
  battery_last_updated?: string | null;
  morning_selfie_taken?: boolean;
  morning_selfie_url?: string | null;
  morning_selfie_taken_at?: string | null;
  checklist_verified_count?: number;
  checklist_total_count?: number;
}

export type AccountStatus = 
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'DEACTIVATED'
  | 'PENDING_SETUP';

export type ElectionType =
  | 'GOVERNORSHIP'
  | 'LOCAL_GOVERNMENT_CHAIRMANSHIP';

export type ElectionStatus =
  | 'DRAFT'
  | 'CONFIGURED'
  | 'ACTIVE'
  | 'PAUSED'
  | 'COMPLETED'
  | 'ARCHIVED';

export type MaterialStatus =
  | 'PRESENT'
  | 'MISSING'
  | 'LATE'
  | 'DAMAGED'
  | 'INSUFFICIENT'
  | 'UNKNOWN';

export type ReportType =
  | 'PRE_ELECTION'
  | 'ARRIVAL'
  | 'POLLING_UNIT_READINESS'
  | 'MATERIALS_CHECK'
  | 'OPENING'
  | 'LIVE_MONITORING'
  | 'INCIDENT'
  | 'RESULT'
  | 'COLLATION'
  | 'CLOSING'
  | 'POST_ELECTION';

export type ReportStatus =
  | 'DRAFT'
  | 'QUEUED'
  | 'SUBMITTED'
  | 'SYSTEM_VERIFIED'
  | 'UNDER_REVIEW'
  | 'ORGANISATION_REVIEWED'
  | 'APPROVED'
  | 'REJECTED'
  | 'CLARIFICATION_REQUIRED'
  | 'PUBLISHED';

export type IncidentSeverity =
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'CRITICAL'
  | 'EMERGENCY';

export type IncidentCategory =
  | 'BVAS_ISSUE'
  | 'BALLOT_PAPER_ISSUE'
  | 'RESULT_SHEET_ISSUE'
  | 'BALLOT_BOX_ISSUE'
  | 'SECURITY_PRESENCE'
  | 'VIOLENCE'
  | 'INTIMIDATION'
  | 'VOTE_BUYING'
  | 'VOTER_SUPPRESSION'
  | 'MEDICAL_EMERGENCY'
  | 'MISSING_OFFICIAL'
  | 'MISSING_MATERIAL'
  | 'POLLING_INTERRUPTION'
  | 'POLLING_RESUMED'
  | 'QUEUE_ISSUE'
  | 'ACCREDITATION_ISSUE'
  | 'OTHER';

export type IncidentStatus =
  | 'REPORTED'
  | 'ACKNOWLEDGED'
  | 'INVESTIGATING'
  | 'RESOLVED'
  | 'CLOSED';

export type EvidenceType =
  | 'PHOTO'
  | 'VIDEO'
  | 'RESULT_SHEET'
  | 'DOCUMENT'
  | 'SUPPORTING_IMAGE';

export type SelfieType =
  | 'CHECK_IN'
  | 'REPORT_VERIFICATION'
  | 'RESULT_SUBMISSION'
  | 'INCIDENT_REPORT'
  | 'EMERGENCY';

export type VerificationLevel =
  | 'AGENT_REPORTED'
  | 'SYSTEM_VERIFIED'
  | 'ORGANISATION_REVIEWED'
  | 'PUBLISHED'
  | 'OFFICIALLY_DECLARED';

export type PublicVerificationStatus =
  | 'REPORTED'
  | 'UNDER_REVIEW'
  | 'DISCREPANCY_DETECTED'
  | 'ORGANISATION_VERIFIED'
  | 'OFFICIALLY_DECLARED'
  | 'EVIDENCE_UNAVAILABLE'
  | 'NO_REPORT_RECEIVED';

export type MessageStatus =
  | 'SENDING'
  | 'SENT'
  | 'DELIVERED'
  | 'READ'
  | 'FAILED'
  | 'QUEUED_OFFLINE';

export type NotificationPriority =
  | 'CRITICAL'
  | 'HIGH'
  | 'NORMAL'
  | 'INFORMATIONAL';

export type SyncStatus =
  | 'DRAFT'
  | 'QUEUED'
  | 'UPLOADING'
  | 'SUBMITTED'
  | 'SYNCED'
  | 'FAILED'
  | 'REQUIRES_RETRY';

export type ReviewStatus =
  | 'NEW'
  | 'ASSIGNED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'CLARIFICATION_REQUIRED';

export type DataRetentionStatus =
  | 'ACTIVE'
  | 'REJECTED'
  | 'VOIDED'
  | 'ARCHIVED';

export type ReportingWindow =
  | 'PRE_ELECTION'
  | 'OPENING'
  | 'LIVE_MONITORING'
  | 'CLOSING'
  | 'RESULT_REPORTING'
  | 'COLLATION'
  | 'POST_ELECTION';

// === Entity Types ===

export interface Organisation {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  organisation_id: string | null;
  email: string | null;
  phone: string | null;
  password?: string;
  full_name: string;
  role: UserRole;
  account_status: AccountStatus;
  avatar_url: string | null;
  last_login_at: string | null;
  last_active_at: string | null;
  is_online: boolean;
  current_device_info: Record<string, unknown> | null;
  assigned_senatorial_district_id?: string | null;
  assigned_federal_constituency_id?: string | null;
  assigned_lga_id?: string | null;
  assigned_ward_id?: string | null;
  assigned_polling_unit_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface State {
  id: string;
  name: string;
  code: string | null;
  created_at: string;
}

export interface SenatorialDistrict {
  id: string;
  state_id: string;
  name: string;
  code: string | null;
  created_at: string;
}

export interface FederalConstituency {
  id: string;
  state_id: string;
  senatorial_district_id: string;
  name: string;
  code: string | null;
  created_at: string;
}

export interface LGA {
  id: string;
  state_id: string;
  senatorial_district_id: string;
  federal_constituency_id: string | null;
  name: string;
  code: string | null;
  created_at: string;
}

export interface Ward {
  id: string;
  lga_id: string;
  state_id: string;
  name: string;
  code: string | null;
  created_at: string;
}

export interface PollingUnit {
  id: string;
  ward_id: string;
  lga_id: string;
  state_id: string;
  federal_constituency_id: string | null;
  senatorial_district_id: string | null;
  name: string;
  code: string | null;
  delimitation_code: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CollationCentre {
  id: string;
  name: string;
  lga_id: string | null;
  ward_id: string | null;
  state_id: string;
  level: 'WARD' | 'LGA' | 'STATE' | 'FEDERAL_CONSTITUENCY' | 'SENATORIAL_DISTRICT';
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export interface Election {
  id: string;
  organisation_id: string;
  name: string;
  election_type: ElectionType;
  status: ElectionStatus;
  election_date: string;
  opening_time: string | null;
  closing_time: string | null;
  is_active: boolean;
  state_id: string | null;
  senatorial_district_id: string | null;
  federal_constituency_id: string | null;
  configuration: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ReportingWindowConfig {
  id: string;
  election_id: string;
  window_type: ReportingWindow;
  start_time: string;
  end_time: string;
  is_active: boolean;
  created_at: string;
}

export interface Party {
  id: string;
  name: string;
  abbreviation: string;
  logo_url: string | null;
  colour: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Candidate {
  id: string;
  election_id: string;
  party_id: string;
  full_name: string;
  position: string | null;
  photo_url: string | null;
  is_active: boolean;
  created_at: string;
  // Joined fields
  party?: Party;
}

export interface AgentAssignment {
  id: string;
  agent_id: string;
  election_id: string;
  polling_unit_id: string;
  ward_id: string;
  lga_id: string;
  federal_constituency_id: string | null;
  senatorial_district_id: string | null;
  supervisor_id: string | null;
  is_active: boolean;
  assigned_at: string;
  deactivated_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  polling_unit?: PollingUnit;
  ward?: Ward;
  lga?: LGA;
  election?: Election;
  supervisor?: Profile;
}

export interface SupervisorAssignment {
  id: string;
  supervisor_id: string;
  election_id: string;
  lga_id: string | null;
  ward_id: string | null;
  is_active: boolean;
  assigned_at: string;
  created_at: string;
  updated_at: string;
}

export interface CheckIn {
  id: string;
  agent_id: string;
  election_id: string;
  polling_unit_id: string;
  assignment_id: string;
  selfie_url: string | null;
  selfie_cloudinary_id: string | null;
  latitude: number | null;
  longitude: number | null;
  location_available: boolean;
  device_info: Record<string, unknown> | null;
  session_info: Record<string, unknown> | null;
  connectivity_status: string | null;
  checked_in_at: string;
  server_received_at: string;
  idempotency_key: string;
  created_at: string;
}

export interface Report {
  id: string;
  idempotency_key: string;
  agent_id: string;
  election_id: string;
  polling_unit_id: string;
  assignment_id: string;
  report_type: ReportType;
  status: ReportStatus;
  verification_level: VerificationLevel;
  retention_status: DataRetentionStatus;
  title: string | null;
  content: Record<string, unknown>;
  selfie_url: string | null;
  selfie_cloudinary_id: string | null;
  latitude: number | null;
  longitude: number | null;
  location_available: boolean;
  device_info: Record<string, unknown> | null;
  device_timestamp: string | null;
  server_received_at: string;
  submitted_outside_window: boolean;
  reporting_window: ReportingWindow | null;
  sync_status: SyncStatus;
  ai_analysis: Record<string, unknown> | null;
  reviewer_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  published_at: string | null;
  published_by: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  agent?: Profile;
  polling_unit?: PollingUnit;
  evidence?: Evidence[];
}

export interface Incident {
  id: string;
  idempotency_key: string;
  report_id: string | null;
  agent_id: string;
  election_id: string;
  polling_unit_id: string | null;
  category: IncidentCategory;
  severity: IncidentSeverity;
  status: IncidentStatus;
  title: string | null;
  description: string;
  selfie_url: string | null;
  selfie_cloudinary_id: string | null;
  latitude: number | null;
  longitude: number | null;
  location_available: boolean;
  device_timestamp: string | null;
  server_received_at: string;
  is_emergency: boolean;
  ai_analysis: Record<string, unknown> | null;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  closed_by: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  agent?: Profile;
  polling_unit?: PollingUnit;
}

/** An SOS or incident report sent by a field agent */
export interface FieldAlert {
  id: string;
  kind: 'SOS' | 'REPORT';
  /** Sent when no election was being held at the agent's location */
  drill: boolean;
  location_confirmed: boolean;
  agent_name: string;
  agent_phone: string;
  pu_name: string | null;
  pu_code: string | null;
  ward_name: string | null;
  lga_id: string | null;
  lga_name: string | null;
  category: string;
  description: string;
  photo_url: string | null;
  source: 'PORTAL' | 'WHATSAPP';
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
  /** People reached by WhatsApp */
  notified: number;
  created_at: string;
  handled_by?: string;
  handled_at?: string;
}

/** Something a staff member did, shown to the State Field Supervisor */
export interface StaffActivity {
  at: string;
  staff_id: string;
  name: string;
  role: UserRole;
  action: string;
  lga_id: string | null;
  subject: string | null;
  training: boolean;
}

export interface IncidentUpdate {
  id: string;
  incident_id: string;
  updated_by: string;
  previous_status: IncidentStatus;
  new_status: IncidentStatus;
  notes: string | null;
  created_at: string;
}

export interface Emergency {
  id: string;
  idempotency_key: string;
  incident_id: string | null;
  agent_id: string;
  election_id: string;
  polling_unit_id: string | null;
  description: string;
  selfie_url: string | null;
  selfie_cloudinary_id: string | null;
  latitude: number | null;
  longitude: number | null;
  location_available: boolean;
  device_timestamp: string | null;
  server_received_at: string;
  is_active: boolean;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export type ResultSource = 'WEBAPP' | 'MOBILE_APP' | 'WHATSAPP' | 'API';

export interface Result {
  id: string;
  /** Practice submission: stored apart from live results and never counted with them */
  is_training?: boolean;
  idempotency_key: string;
  agent_id: string;
  election_id: string;
  polling_unit_id: string;
  assignment_id: string;
  /** Channel through which this result was submitted */
  source?: ResultSource;
  /** Phone number of the agent (populated for WHATSAPP submissions) */
  agent_phone?: string | null;
  accredited_voters: number | null;
  total_votes_cast: number | null;
  valid_votes: number | null;
  invalid_votes: number | null;
  selfie_url: string | null;
  selfie_cloudinary_id: string | null;
  morning_selfie_url?: string | null;
  morning_selfie_cloudinary_id?: string | null;
  result_sheet_url: string | null;
  result_sheet_cloudinary_id: string | null;
  latitude: number | null;
  longitude: number | null;
  location_available: boolean;
  device_timestamp: string | null;
  server_received_at: string;
  status: ReportStatus;
  verification_level: VerificationLevel;
  has_mathematical_discrepancy: boolean;
  discrepancy_explanation: string | null;
  is_consistent_with_other_agents: boolean | null;
  ai_analysis: Record<string, unknown> | null;
  reviewer_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  published_at: string | null;
  published_by: string | null;
  revision_number: number;
  is_latest_revision: boolean;
  previous_revision_id: string | null;
  // Clarification workflow fields
  clarification_requested_at?: string | null;
  clarification_requested_by?: string | null;
  clarification_response?: string | null;
  clarification_responded_at?: string | null;
  clarification_escalated_at?: string | null;
  clarification_escalated_to?: string | null;
  /** Location stamps and original photo fingerprints from the agent's phone */
  evidence?: ResultEvidence | null;
  sync_status: SyncStatus;
  created_at: string;
  updated_at: string;
  // Joined fields
  entries?: ResultEntry[];
  agent?: Profile;
  polling_unit?: PollingUnit;
}

/** An agent's attendance for one day (WAT), shared by the portal and WhatsApp */
export interface AgentCheckIn {
  date: string;
  selfie_url?: string;
  checklist_done?: number;
}

export interface ResultEntry {
  id: string;
  result_id: string;
  candidate_id: string;
  party_id: string;
  votes: number;
  created_at: string;
  // Joined fields
  candidate?: Candidate;
  party?: Party;
}

export interface ResultRevision {
  id: string;
  result_id: string;
  revision_number: number;
  previous_data: Record<string, unknown>;
  new_data: Record<string, unknown>;
  reason: string;
  revised_by: string;
  evidence_url: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
}

export interface Evidence {
  id: string;
  report_id: string | null;
  result_id: string | null;
  incident_id: string | null;
  emergency_id: string | null;
  agent_id: string;
  election_id: string;
  evidence_type: EvidenceType;
  file_url: string | null;
  cloudinary_id: string | null;
  thumbnail_url: string | null;
  original_filename: string | null;
  file_size_bytes: number | null;
  mime_type: string | null;
  file_metadata: Record<string, unknown> | null;
  caption: string | null;
  is_private: boolean;
  upload_status: SyncStatus;
  created_at: string;
}

export interface Selfie {
  id: string;
  agent_id: string;
  election_id: string;
  selfie_type: SelfieType;
  report_id: string | null;
  result_id: string | null;
  check_in_id: string | null;
  incident_id: string | null;
  file_url: string;
  cloudinary_id: string | null;
  thumbnail_url: string | null;
  capture_timestamp: string;
  server_received_at: string;
  latitude: number | null;
  longitude: number | null;
  device_info: Record<string, unknown> | null;
  file_metadata: Record<string, unknown> | null;
  is_live_capture: boolean;
  created_at: string;
}

export interface Conversation {
  id: string;
  election_id: string;
  agent_id: string;
  supervisor_id: string;
  is_active: boolean;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  agent?: Profile;
  supervisor?: Profile;
  last_message?: Message;
  unread_count?: number;
  title?: string;
  subtitle?: string;
  conversation_type?: 'SUPERVISOR_ACTIVE' | 'SUPERVISOR_ARCHIVED' | 'SITUATION_ROOM' | 'FIELD_AGENT' | 'LGA_DESK';
  reassigned_from_supervisor_name?: string;
  reassigned_at?: string;
  reassigned_reason?: string;
  participant_name?: string;
  participant_role?: string;
  participant_avatar?: string | null;
  participant_phone?: string;
  participant_pu?: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  message_status: MessageStatus;
  idempotency_key: string;
  is_edited: boolean;
  original_content: string | null;
  edited_at: string | null;
  is_escalated: boolean;
  escalated_to: string | null;
  escalated_at: string | null;
  referenced_report_id: string | null;
  referenced_incident_id: string | null;
  referenced_result_id: string | null;
  reply_to_message_id: string | null;
  is_deleted: boolean;
  deleted_at: string | null;
  deleted_by: string | null;
  created_at: string;
  // Joined fields
  sender?: Profile;
  attachments?: MessageAttachment[];
}

export interface MessageAttachment {
  id: string;
  message_id: string;
  file_url: string;
  cloudinary_id: string | null;
  file_type: string | null;
  file_name: string | null;
  file_size_bytes: number | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  priority: NotificationPriority;
  title: string;
  body: string | null;
  data: Record<string, unknown> | null;
  link: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface ReviewTask {
  id: string;
  report_id: string | null;
  result_id: string | null;
  incident_id: string | null;
  election_id: string;
  assigned_to: string | null;
  status: ReviewStatus;
  priority: NotificationPriority;
  reason: string | null;
  reviewer_notes: string | null;
  resolution: string | null;
  created_at: string;
  updated_at: string;
}

export interface Discrepancy {
  id: string;
  election_id: string;
  polling_unit_id: string;
  discrepancy_type: string;
  description: string;
  result_ids: string[];
  report_ids: string[];
  severity: IncidentSeverity;
  status: ReviewStatus;
  resolved_by: string | null;
  resolved_at: string | null;
  resolution_notes: string | null;
  ai_analysis: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  action: string;
  resource_type: string | null;
  resource_id: string | null;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  session_id: string | null;
  created_at: string;
}

// === UI Helper Types ===

export interface SituationRoomMetrics {
  total_polling_units: number;
  assigned_polling_units: number;
  unassigned_polling_units: number;
  agents_assigned: number;
  agents_online: number;
  agents_offline: number;
  agents_checked_in: number;
  agents_not_checked_in: number;
  reports_received: number;
  reports_pending: number;
  reports_under_review: number;
  verified_reports: number;
  active_incidents: number;
  emergencies: number;
  result_submissions: number;
  verified_results: number;
  discrepancies: number;
  coverage_percentage: number;
}

export interface PollingUnitStatus {
  id: string;
  name: string;
  status: 
    | 'NOT_ASSIGNED'
    | 'ASSIGNED'
    | 'CHECKED_IN'
    | 'REPORTING'
    | 'AWAITING_REPORT'
    | 'EMERGENCY'
    | 'INCIDENT'
    | 'RESULT_SUBMITTED'
    | 'RESULT_VERIFIED'
    | 'DISCREPANCY'
    | 'COMPLETE';
  agents: Profile[];
  lga: LGA;
  ward: Ward;
}

export interface ActivityFeedItem {
  id: string;
  timestamp: string;
  type: string;
  description: string;
  agent?: Profile;
  polling_unit?: PollingUnit;
  lga?: LGA;
  severity?: IncidentSeverity;
}

// === Offline Sync Types ===

export interface PendingSubmission {
  id: string;
  idempotency_key: string;
  type: 'report' | 'incident' | 'emergency' | 'result' | 'check_in' | 'message' | 'evidence';
  data: Record<string, unknown>;
  status: SyncStatus;
  retry_count: number;
  created_at: string;
  last_attempted_at: string | null;
  error_message: string | null;
}
