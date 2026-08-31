// Shared response envelope shapes from the backend
export interface ApiListResponse<T> {
  success: boolean
  message: string
  count: number
  next: string | null
  previous: string | null
  data: T[]
}

export interface ApiDetailResponse<T> {
  success: boolean
  message: string
  data: T
}

export interface ApiWriteResponse {
  success: boolean
  message: string
  data: { id: number }
}

export interface ApiErrorResponse {
  success: false
  message: string
  errors?: Record<string, string[]>
}

export interface PaginationParams {
  page?: number
  page_size?: number
  search?: string
  include_inactive?: boolean
}

// ─── Trading Partner ──────────────────────────────────────────
export interface TradingPartner {
  id: number
  name: string
  sender_id: string
  receiver_id: string
  environment: 'TEST' | 'PRODUCTION'
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── Provider Billing Profile ─────────────────────────────────
export interface ProviderBillingProfile {
  id: number
  legal_name: string
  billing_name: string | null
  npi: string | null
  location_id: string | null
  medicaid_provider_id: string | null
  city: string | null
  state: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── Patient ─────────────────────────────────────────────────
export interface Patient {
  id: number
  first_name: string
  last_name: string
  medicaid_member_id: string | null
  date_of_birth: string | null
  county: string | null
  address: string | null
  city: string | null
  state: string | null
  zip_code: string | null
  gender: string | null
  phone: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── NEMT Trip ───────────────────────────────────────────────
export interface NemtTrip {
  id: number
  patient: number
  patient_name: string | null
  provider: number
  provider_name: string | null
  service_date: string
  pickup: string
  dropoff: string
  one_way_miles: string
  mileage_units: string
  charge: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LongDistanceCheckResult {
  one_way_miles: number
  mileage_units: number
  county_type: string
  verification_threshold: number
  review_threshold: number
  needs_verification: boolean
  attachment_required: boolean
  attachment_route: string
}

// ─── Long Distance Rule ──────────────────────────────────────
export interface LongDistanceRule {
  id: number
  county_type: string
  review_threshold: number
  verification_threshold: number
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── Claim ───────────────────────────────────────────────────
export type ClaimStatus =
  | 'DRAFT'
  | 'DOCUMENTS_REQUIRED'
  | 'DOCUMENTS_COMPLETE'
  | 'READY_FOR_837P'
  | 'EDI_SENT'
  | 'EDI_ACCEPTED'
  | 'ATTACHMENT_REQUIRED'
  | 'ATTACHMENT_QUEUED'
  | 'ATTACHMENT_SUBMITTED'
  | 'ATTACHMENT_CONFIRMED'
  | 'UNDER_REVIEW'
  | 'PAID'
  | 'DENIED'

export interface Claim {
  id: number
  claim_number: string | null
  external_id: string | null
  trip: number
  trip_label: string | null
  patient_id: number | null
  provider_id: number | null
  diagnosis_code: string | null
  place_of_service: string | null
  total_charge: string
  status: ClaimStatus
  attachment_required: boolean
  attachment_route: string
  attachment_status: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── Claim Document ──────────────────────────────────────────
export interface ClaimDocument {
  id: number
  claim: number
  document_type: string
  file_name: string | null
  document_hash: string | null
  is_signed: boolean
  status: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── Claim Service Line ──────────────────────────────────────
export interface ClaimServiceLine {
  id: number
  claim: number
  procedure_code: string | null
  modifier: string | null
  units: string
  mileage: string | null
  unit_charge: string
  total_charge: string
  service_date: string | null
  diagnosis_pointer: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── Submission Batch ────────────────────────────────────────
export type BatchStatus = 'DRAFT' | 'READY' | 'GENERATED' | 'SUBMITTED' | 'ACKNOWLEDGED' | 'FAILED'

export interface SubmissionBatch {
  id: number
  batch_number: string
  trading_partner: number
  trading_partner_name?: string
  environment: 'TEST' | 'PRODUCTION'
  claim_count: number
  total_amount: string
  status: BatchStatus
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface BatchClaim {
  id: number
  batch: number
  claim: number
  claim_number: string | null
  st02: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── Attachment Submission ───────────────────────────────────
export interface AttachmentSubmission {
  id: number
  claim: number
  claim_number: string | null
  channel: string
  submission_reference: string | null
  status: string
  submitted_at: string | null
  confirmed_at: string | null
  notes: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── EDI Control Number ──────────────────────────────────────
export interface EDIControlNumber {
  id: number
  batch: number
  batch_number: string | null
  environment: 'TEST' | 'PRODUCTION'
  isa13: string
  gs06: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── EDI File ────────────────────────────────────────────────
export type EDIFileStatus = 'GENERATED' | 'UPLOAD_QUEUED' | 'UPLOADED' | 'ACKNOWLEDGED' | 'FAILED' | 'ARCHIVED'

export interface EDIFile {
  id: number
  batch: number
  batch_number: string | null
  control_number: number | null
  transaction_type: string
  filename: string | null
  file_hash: string | null
  path_or_blob_ref: string | null
  status: EDIFileStatus
  uploaded_at: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── Transfer Log ────────────────────────────────────────────
export type TransferLogStatus = 'PENDING' | 'IN_PROGRESS' | 'SUCCESS' | 'FAILED'

export interface EDIFileTransferLog {
  id: number
  edi_file: number
  filename: string | null
  channel: string
  status: TransferLogStatus
  attempt: number
  remote_path: string | null
  message: string | null
  detail: string | null
  celery_task_id: string | null
  started_at: string | null
  finished_at: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── EDI Acknowledgement ─────────────────────────────────────
export type AcknowledgementStatus = 'ACCEPTED' | 'REJECTED' | 'PARTIAL' | 'ERROR'

export interface EDIAcknowledgement {
  id: number
  batch: number
  batch_number: string | null
  edi_file: number | null
  ack_type: string
  status: AcknowledgementStatus
  affected_st02: string | null
  raw_file_ref: string | null
  message: string | null
  acknowledged_at: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── SFTP Credentials ────────────────────────────────────────
export interface SFTPCredentials {
  id: number
  name: string
  trading_partner: number
  environment: 'TEST' | 'PRODUCTION'
  host: string
  port: number
  username: string
  auth_type: string
  has_password: boolean
  has_private_key: boolean
  host_fingerprint: string | null
  timeout_seconds: number
  notes: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── SFTP Directory ──────────────────────────────────────────
export interface SFTPDirectory {
  id: number
  credentials: number
  credentials_name: string | null
  name: string | null
  purpose: string
  sending_path: string
  receiving_path: string
  is_active: boolean
  created_at: string
  updated_at: string
}
