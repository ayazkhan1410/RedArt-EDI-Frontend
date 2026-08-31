import apiClient from './client'
import type {
  ApiListResponse,
  ApiDetailResponse,
  ApiWriteResponse,
  PaginationParams,
  TradingPartner,
  ProviderBillingProfile,
  Patient,
  NemtTrip,
  LongDistanceCheckResult,
  LongDistanceRule,
  Claim,
  ClaimDocument,
  ClaimServiceLine,
  SubmissionBatch,
  BatchClaim,
  AttachmentSubmission,
  EDIControlNumber,
  EDIFile,
  EDIFileTransferLog,
  EDIAcknowledgement,
  SFTPCredentials,
  SFTPDirectory,
} from '@/types'

// ─── helpers ─────────────────────────────────────────────────
function params(p: Record<string, unknown>) {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(p)) {
    if (v !== undefined && v !== null && v !== '') out[k] = String(v)
  }
  return out
}

// ─── Trading Partners ─────────────────────────────────────────
export const tradingPartnersApi = {
  list: (p?: PaginationParams & { environment?: string }) =>
    apiClient.get<ApiListResponse<TradingPartner>>('/trading-partners/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<TradingPartner>>(`/trading-partners/${id}/`),
  create: (data: Partial<TradingPartner>) =>
    apiClient.post<ApiWriteResponse>('/trading-partners/', data),
  update: (id: number, data: Partial<TradingPartner>) =>
    apiClient.patch<ApiWriteResponse>(`/trading-partners/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/trading-partners/${id}/`, { params: hard ? { hard: 'true' } : {} }),
}

// ─── Provider Billing Profiles ────────────────────────────────
export const providersApi = {
  list: (p?: PaginationParams & { state?: string }) =>
    apiClient.get<ApiListResponse<ProviderBillingProfile>>('/provider-billing-profiles/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<ProviderBillingProfile>>(`/provider-billing-profiles/${id}/`),
  create: (data: Partial<ProviderBillingProfile>) =>
    apiClient.post<ApiWriteResponse>('/provider-billing-profiles/', data),
  update: (id: number, data: Partial<ProviderBillingProfile>) =>
    apiClient.patch<ApiWriteResponse>(`/provider-billing-profiles/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/provider-billing-profiles/${id}/`, { params: hard ? { hard: 'true' } : {} }),
}

// ─── Patients ─────────────────────────────────────────────────
export const patientsApi = {
  list: (p?: PaginationParams & { county?: string }) =>
    apiClient.get<ApiListResponse<Patient>>('/patients/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<Patient>>(`/patients/${id}/`),
  create: (data: Partial<Patient>) =>
    apiClient.post<ApiWriteResponse>('/patients/', data),
  update: (id: number, data: Partial<Patient>) =>
    apiClient.patch<ApiWriteResponse>(`/patients/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/patients/${id}/`, { params: hard ? { hard: 'true' } : {} }),
}

// ─── NEMT Trips ───────────────────────────────────────────────
export const nemtTripsApi = {
  list: (p?: PaginationParams & { patient_id?: number; provider_id?: number; service_date_from?: string; service_date_to?: string; min_miles?: string }) =>
    apiClient.get<ApiListResponse<NemtTrip>>('/nemt-trips/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<NemtTrip>>(`/nemt-trips/${id}/`),
  create: (data: Partial<NemtTrip>) =>
    apiClient.post<ApiWriteResponse>('/nemt-trips/', data),
  update: (id: number, data: Partial<NemtTrip>) =>
    apiClient.patch<ApiWriteResponse>(`/nemt-trips/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/nemt-trips/${id}/`, { params: hard ? { hard: 'true' } : {} }),
  longDistanceCheck: (id: number) =>
    apiClient.get<ApiDetailResponse<LongDistanceCheckResult>>(`/nemt-trips/${id}/long-distance-check/`),
}

// ─── Long Distance Rules ──────────────────────────────────────
export const longDistanceRulesApi = {
  list: (p?: PaginationParams & { county_type?: string }) =>
    apiClient.get<ApiListResponse<LongDistanceRule>>('/long-distance-rules/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<LongDistanceRule>>(`/long-distance-rules/${id}/`),
  create: (data: Partial<LongDistanceRule>) =>
    apiClient.post<ApiWriteResponse>('/long-distance-rules/', data),
  update: (id: number, data: Partial<LongDistanceRule>) =>
    apiClient.patch<ApiWriteResponse>(`/long-distance-rules/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/long-distance-rules/${id}/`, { params: hard ? { hard: 'true' } : {} }),
}

// ─── Claims ───────────────────────────────────────────────────
export const claimsApi = {
  list: (p?: PaginationParams & { status?: string; trip_id?: number; attachment_required?: boolean }) =>
    apiClient.get<ApiListResponse<Claim>>('/claims/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<Claim>>(`/claims/${id}/`),
  create: (data: Partial<Claim>) =>
    apiClient.post<ApiWriteResponse>('/claims/', data),
  update: (id: number, data: Partial<Claim>) =>
    apiClient.patch<ApiWriteResponse>(`/claims/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/claims/${id}/`, { params: hard ? { hard: 'true' } : {} }),
  fromTrip: (data: { trip_id: number; claim_number?: string; external_id?: string; diagnosis_code?: string; place_of_service?: string; procedure_code?: string; create_service_line?: boolean }) =>
    apiClient.post<ApiWriteResponse>('/claims/from-trip/', data),
  documentStatus: (id: number) =>
    apiClient.get(`/claims/${id}/document-status/`),
}

// ─── Claim Documents ─────────────────────────────────────────
export const claimDocumentsApi = {
  list: (p?: PaginationParams & { claim_id?: number; document_type?: string; status?: string }) =>
    apiClient.get<ApiListResponse<ClaimDocument>>('/claim-documents/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<ClaimDocument>>(`/claim-documents/${id}/`),
  create: (data: Partial<ClaimDocument>) =>
    apiClient.post<ApiWriteResponse>('/claim-documents/', data),
  update: (id: number, data: Partial<ClaimDocument>) =>
    apiClient.patch<ApiWriteResponse>(`/claim-documents/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/claim-documents/${id}/`, { params: hard ? { hard: 'true' } : {} }),
}

// ─── Claim Service Lines ──────────────────────────────────────
export const serviceLinesApi = {
  list: (p?: PaginationParams & { claim_id?: number }) =>
    apiClient.get<ApiListResponse<ClaimServiceLine>>('/claim-service-lines/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<ClaimServiceLine>>(`/claim-service-lines/${id}/`),
  create: (data: Partial<ClaimServiceLine>) =>
    apiClient.post<ApiWriteResponse>('/claim-service-lines/', data),
  update: (id: number, data: Partial<ClaimServiceLine>) =>
    apiClient.patch<ApiWriteResponse>(`/claim-service-lines/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/claim-service-lines/${id}/`, { params: hard ? { hard: 'true' } : {} }),
}

// ─── Submission Batches ───────────────────────────────────────
export const batchesApi = {
  list: (p?: PaginationParams & { status?: string; environment?: string; trading_partner_id?: number }) =>
    apiClient.get<ApiListResponse<SubmissionBatch>>('/submission-batches/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<SubmissionBatch>>(`/submission-batches/${id}/`),
  create: (data: Partial<SubmissionBatch>) =>
    apiClient.post<ApiWriteResponse>('/submission-batches/', data),
  update: (id: number, data: Partial<SubmissionBatch>) =>
    apiClient.patch<ApiWriteResponse>(`/submission-batches/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/submission-batches/${id}/`, { params: hard ? { hard: 'true' } : {} }),
  addClaim: (batchId: number, data: { claim_id: number; st02?: string }) =>
    apiClient.post<ApiWriteResponse>(`/submission-batches/${batchId}/add-claim/`, data),
}

// ─── Batch Claims ─────────────────────────────────────────────
export const batchClaimsApi = {
  list: (p?: PaginationParams & { batch_id?: number; claim_id?: number }) =>
    apiClient.get<ApiListResponse<BatchClaim>>('/batch-claims/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<BatchClaim>>(`/batch-claims/${id}/`),
  create: (data: Partial<BatchClaim>) =>
    apiClient.post<ApiWriteResponse>('/batch-claims/', data),
  update: (id: number, data: Partial<BatchClaim>) =>
    apiClient.patch<ApiWriteResponse>(`/batch-claims/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/batch-claims/${id}/`, { params: hard ? { hard: 'true' } : {} }),
}

// ─── Attachment Submissions ───────────────────────────────────
export const attachmentsApi = {
  list: (p?: PaginationParams & { claim_id?: number; status?: string; channel?: string }) =>
    apiClient.get<ApiListResponse<AttachmentSubmission>>('/attachment-submissions/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<AttachmentSubmission>>(`/attachment-submissions/${id}/`),
  create: (data: Partial<AttachmentSubmission>) =>
    apiClient.post<ApiWriteResponse>('/attachment-submissions/', data),
  update: (id: number, data: Partial<AttachmentSubmission>) =>
    apiClient.patch<ApiWriteResponse>(`/attachment-submissions/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/attachment-submissions/${id}/`, { params: hard ? { hard: 'true' } : {} }),
}

// ─── EDI Control Numbers ──────────────────────────────────────
export const controlNumbersApi = {
  list: (p?: PaginationParams & { batch_id?: number; environment?: string }) =>
    apiClient.get<ApiListResponse<EDIControlNumber>>('/edi-control-numbers/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<EDIControlNumber>>(`/edi-control-numbers/${id}/`),
  create: (data: Partial<EDIControlNumber>) =>
    apiClient.post<ApiWriteResponse>('/edi-control-numbers/', data),
  update: (id: number, data: Partial<EDIControlNumber>) =>
    apiClient.patch<ApiWriteResponse>(`/edi-control-numbers/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/edi-control-numbers/${id}/`, { params: hard ? { hard: 'true' } : {} }),
  allocate: (data: { batch_id: number; environment?: string; isa13?: string; gs06?: string }) =>
    apiClient.post<ApiWriteResponse>('/edi-control-numbers/allocate/', data),
}

// ─── EDI Files ────────────────────────────────────────────────
export const ediFilesApi = {
  list: (p?: PaginationParams & { batch_id?: number; status?: string; transaction_type?: string }) =>
    apiClient.get<ApiListResponse<EDIFile>>('/edi-files/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<EDIFile>>(`/edi-files/${id}/`),
  create: (data: Partial<EDIFile>) =>
    apiClient.post<ApiWriteResponse>('/edi-files/', data),
  update: (id: number, data: Partial<EDIFile>) =>
    apiClient.patch<ApiWriteResponse>(`/edi-files/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/edi-files/${id}/`, { params: hard ? { hard: 'true' } : {} }),
  fromBatch: (data: { batch_id: number; transaction_type?: string; filename?: string; file_hash?: string }) =>
    apiClient.post<ApiWriteResponse>('/edi-files/from-batch/', data),
  generate837P: (data: { batch_id: number }) =>
    apiClient.post<ApiWriteResponse>('/edi-files/generate-837p/', data),
  markUploaded: (id: number, data?: { uploaded_at?: string; path_or_blob_ref?: string }) =>
    apiClient.post<ApiWriteResponse>(`/edi-files/${id}/mark-uploaded/`, data ?? {}),
  queueUpload: (id: number, data?: { credentials_id?: number; directory_id?: number }) =>
    apiClient.post<ApiWriteResponse>(`/edi-files/${id}/upload/`, data ?? {}),
}

// ─── Transfer Logs ────────────────────────────────────────────
export const transferLogsApi = {
  list: (p?: PaginationParams & { edi_file_id?: number; channel?: string; status?: string }) =>
    apiClient.get<ApiListResponse<EDIFileTransferLog>>('/edi-file-transfer-logs/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<EDIFileTransferLog>>(`/edi-file-transfer-logs/${id}/`),
}

// ─── EDI Acknowledgements ─────────────────────────────────────
export const acknowledgementsApi = {
  list: (p?: PaginationParams & { batch_id?: number; status?: string; ack_type?: string; affected_st02?: string }) =>
    apiClient.get<ApiListResponse<EDIAcknowledgement>>('/edi-acknowledgements/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<EDIAcknowledgement>>(`/edi-acknowledgements/${id}/`),
  create: (data: Partial<EDIAcknowledgement>) =>
    apiClient.post<ApiWriteResponse>('/edi-acknowledgements/', data),
  update: (id: number, data: Partial<EDIAcknowledgement>) =>
    apiClient.patch<ApiWriteResponse>(`/edi-acknowledgements/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/edi-acknowledgements/${id}/`, { params: hard ? { hard: 'true' } : {} }),
  apply: (data: { batch_id: number; ack_type?: string; status?: string; affected_st02?: string; message?: string; raw_file_ref?: string; acknowledged_at?: string }) =>
    apiClient.post<ApiWriteResponse>('/edi-acknowledgements/apply/', data),
}

// ─── SFTP Credentials ─────────────────────────────────────────
export const sftpCredentialsApi = {
  list: (p?: PaginationParams & { environment?: string; trading_partner_id?: number }) =>
    apiClient.get<ApiListResponse<SFTPCredentials>>('/sftp-credentials/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<SFTPCredentials>>(`/sftp-credentials/${id}/`),
  create: (data: Record<string, unknown>) =>
    apiClient.post<ApiWriteResponse>('/sftp-credentials/', data),
  update: (id: number, data: Record<string, unknown>) =>
    apiClient.patch<ApiWriteResponse>(`/sftp-credentials/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/sftp-credentials/${id}/`, { params: hard ? { hard: 'true' } : {} }),
}

// ─── SFTP Directories ─────────────────────────────────────────
export const sftpDirectoriesApi = {
  list: (p?: PaginationParams & { credentials_id?: number; purpose?: string }) =>
    apiClient.get<ApiListResponse<SFTPDirectory>>('/sftp-directories/', { params: params({ ...p }) }),
  get: (id: number) =>
    apiClient.get<ApiDetailResponse<SFTPDirectory>>(`/sftp-directories/${id}/`),
  create: (data: Record<string, unknown>) =>
    apiClient.post<ApiWriteResponse>('/sftp-directories/', data),
  update: (id: number, data: Record<string, unknown>) =>
    apiClient.patch<ApiWriteResponse>(`/sftp-directories/${id}/`, data),
  delete: (id: number, hard = false) =>
    apiClient.delete(`/sftp-directories/${id}/`, { params: hard ? { hard: 'true' } : {} }),
}
