import type {
  DocumentStatus,
  PackReadiness,
  PipelineStage,
  RequirementOutcome,
} from '@/lib/types';

/** Presentation mapping. The words here are the words the desk uses. */

export const DOCUMENT_STATUS_LABEL: Record<DocumentStatus, string> = {
  valid: 'Valid',
  expiring_60: 'Expires < 60 d',
  expiring_30: 'Expires < 30 d',
  expired: 'Expired',
};

export const DOCUMENT_STATUS_CHIP: Record<DocumentStatus, string> = {
  valid: 'chip chip-valid',
  expiring_60: 'chip chip-soon60',
  expiring_30: 'chip chip-soon30',
  expired: 'chip chip-expired',
};

export const OUTCOME_LABEL: Record<RequirementOutcome, string> = {
  satisfied: 'On file',
  expiring_soon: 'Expiring',
  insufficient_validity: 'Short window',
  expired: 'Expired',
  missing: 'Not held',
};

export const OUTCOME_CHIP: Record<RequirementOutcome, string> = {
  satisfied: 'chip chip-valid',
  expiring_soon: 'chip chip-soon60',
  insufficient_validity: 'chip chip-soon30',
  expired: 'chip chip-expired',
  missing: 'chip chip-absent',
};

export const OUTCOME_STRIPE: Record<RequirementOutcome, string> = {
  satisfied: 'var(--valid-br)',
  expiring_soon: 'var(--soon60-fg)',
  insufficient_validity: 'var(--soon30-fg)',
  expired: 'var(--expired-fg)',
  missing: 'var(--absent-fg)',
};

export const READINESS_LABEL: Record<PackReadiness, string> = {
  ready: 'Complete',
  attention: 'Renewals due',
  gaps: 'Gaps',
  blocked: 'Blocked',
};

export const READINESS_CHIP: Record<PackReadiness, string> = {
  ready: 'chip chip-valid',
  attention: 'chip chip-soon60',
  gaps: 'chip chip-soon30',
  blocked: 'chip chip-expired',
};

export const READINESS_STRIPE: Record<PackReadiness, string> = {
  ready: 'var(--valid-fg)',
  attention: 'var(--soon60-fg)',
  gaps: 'var(--soon30-fg)',
  blocked: 'var(--expired-fg)',
};

export const STAGE_LABEL: Record<PipelineStage, string> = {
  unclassified: 'Unclassified',
  awaiting_review: 'Awaiting RA review',
  gaps_flagged: 'Gaps flagged',
  released: 'Released — ready to send',
  sent: 'Sent',
};

/** Short form for the pipeline column headings. */
export const STAGE_SHORT: Record<PipelineStage, string> = {
  unclassified: 'Unclassified',
  awaiting_review: 'Awaiting review',
  gaps_flagged: 'Gaps flagged',
  released: 'Released',
  sent: 'Sent',
};

export const STAGE_ORDER: PipelineStage[] = [
  'unclassified',
  'gaps_flagged',
  'awaiting_review',
  'released',
  'sent',
];

export const URGENCY_CHIP: Record<string, string> = {
  Routine: 'chip chip-plain',
  Priority: 'chip chip-soon60',
  'Tender deadline': 'chip chip-soon30',
};
