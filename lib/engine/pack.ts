/**
 * The DOSSIER rule engine.
 *
 * Given an enquiry, the market rule pack, and the controlled document library,
 * this module computes exactly which documents are required, which of them
 * exist in current form, and what is missing or out of date. It is pure
 * TypeScript: same inputs, same answer, every time.
 *
 * Nothing in this file calls a language model, and nothing downstream is
 * permitted to overrule what it returns.
 */

import type {
  ControlledDocument,
  DocumentStatus,
  DocumentType,
  Enquiry,
  EnquiryPack,
  Market,
  MarketDocumentRequirement,
  PackReadiness,
  PipelineStage,
  Product,
  RequirementOutcome,
  RequirementResult,
} from '@/lib/types';
import { DOCUMENT_TYPE_LABEL, DOCUMENT_TYPE_ORDER, DOCUMENT_TYPE_SCOPE } from '@/lib/types';
import { daysBetween } from './dates';

/** Warning thresholds, in days of remaining validity. */
export const EXPIRY_WINDOW_30 = 30;
export const EXPIRY_WINDOW_60 = 60;

/* ------------------------------------------------------------------ */
/* Version ordering                                                    */
/* ------------------------------------------------------------------ */

/**
 * Compares dotted versions segment by segment, numerically, so 2.10 sorts
 * after 2.9. Returns a negative number when `a` is older than `b`.
 */
export function compareVersions(a: string, b: string): number {
  const left = a.split('.');
  const right = b.split('.');
  const len = Math.max(left.length, right.length);
  for (let i = 0; i < len; i += 1) {
    const l = Number(left[i] ?? 0);
    const r = Number(right[i] ?? 0);
    const lv = Number.isFinite(l) ? l : 0;
    const rv = Number.isFinite(r) ? r : 0;
    if (lv !== rv) return lv - rv;
  }
  return 0;
}

/**
 * Sorts a document series newest-first. Version wins; issue date breaks ties;
 * the id breaks a remaining tie so ordering is stable.
 */
export function sortNewestFirst(docs: ControlledDocument[]): ControlledDocument[] {
  return [...docs].sort((a, b) => {
    const byVersion = compareVersions(b.version, a.version);
    if (byVersion !== 0) return byVersion;
    if (a.issueDate !== b.issueDate) return a.issueDate < b.issueDate ? 1 : -1;
    return a.id < b.id ? 1 : -1;
  });
}

/**
 * A document series is one type of paper for one product and one destination.
 * Only the newest issue of a series is ever used; the rest stay on file as
 * history and must not be counted as live work.
 */
export function seriesKey(doc: ControlledDocument): string {
  return `${doc.type}|${doc.productId ?? '-'}|${doc.market ?? '-'}`;
}

/** The ids of the documents that are the current issue of their series. */
export function currentDocumentIds(library: ControlledDocument[]): Set<string> {
  const groups = new Map<string, ControlledDocument[]>();
  for (const doc of library) {
    const key = seriesKey(doc);
    const group = groups.get(key);
    if (group) group.push(doc);
    else groups.set(key, [doc]);
  }
  const ids = new Set<string>();
  for (const group of groups.values()) {
    ids.add(sortNewestFirst(group)[0]!.id);
  }
  return ids;
}

/* ------------------------------------------------------------------ */
/* Document health                                                     */
/* ------------------------------------------------------------------ */

/**
 * Days of validity remaining. Negative once expired. `null` for documents that
 * carry no expiry date and are controlled by version instead.
 */
export function daysToExpiry(doc: ControlledDocument, asOf: string): number | null {
  if (!doc.expiryDate) return null;
  return daysBetween(asOf, doc.expiryDate);
}

/**
 * Health of a document on a given day. A certificate expiring today is still
 * valid today: it lapses the day after the printed expiry date.
 */
export function documentStatus(doc: ControlledDocument, asOf: string): DocumentStatus {
  const remaining = daysToExpiry(doc, asOf);
  if (remaining === null) return 'valid';
  if (remaining < 0) return 'expired';
  if (remaining <= EXPIRY_WINDOW_30) return 'expiring_30';
  if (remaining <= EXPIRY_WINDOW_60) return 'expiring_60';
  return 'valid';
}

/* ------------------------------------------------------------------ */
/* Candidate selection                                                 */
/* ------------------------------------------------------------------ */

/**
 * Every document in the library that could answer a requirement, before the
 * latest-version rule is applied.
 *
 * Scope decides the address:
 *  - site           product and market must both be unset
 *  - product        product must match, market must be unset
 *  - product_market product and market must both match
 */
export function candidateDocuments(
  library: ControlledDocument[],
  type: DocumentType,
  productId: string | null,
  marketCode: string | null,
): ControlledDocument[] {
  const scope = DOCUMENT_TYPE_SCOPE[type];
  return library.filter((doc) => {
    if (doc.type !== type) return false;
    if (scope === 'site') return doc.productId === null && doc.market === null;
    if (scope === 'product') return doc.productId === productId && doc.market === null;
    return doc.productId === productId && doc.market === marketCode;
  });
}

/* ------------------------------------------------------------------ */
/* Requirement resolution                                              */
/* ------------------------------------------------------------------ */

function outcomeReason(
  outcome: RequirementOutcome,
  requirement: MarketDocumentRequirement,
  doc: ControlledDocument | null,
  remaining: number | null,
  shortfall: number,
): string {
  const label = DOCUMENT_TYPE_LABEL[requirement.documentType];
  switch (outcome) {
    case 'missing':
      return `No ${label} on file for this product and destination.`;
    case 'expired':
      return `${label} ${doc?.version ?? ''} expired ${Math.abs(remaining ?? 0)} days ago.`.replace(
        /\s+/g,
        ' ',
      );
    case 'insufficient_validity':
      return `${label} has ${remaining} days left; this market expects at least ${requirement.minValidityDays} days at despatch — ${shortfall} days short.`;
    case 'expiring_soon':
      return `${label} is valid but expires in ${remaining} days.`;
    case 'satisfied':
    default:
      return remaining === null
        ? `${label} on file at version ${doc?.version ?? '—'}; controlled by version, no expiry.`
        : `${label} valid for a further ${remaining} days.`;
  }
}

/**
 * Tests one requirement against the library and returns the full computation:
 * which document answers it, its health, and why it does or does not pass.
 */
export function resolveRequirement(
  requirement: MarketDocumentRequirement,
  library: ControlledDocument[],
  productId: string | null,
  marketCode: string | null,
  asOf: string,
): RequirementResult {
  const scope = DOCUMENT_TYPE_SCOPE[requirement.documentType];
  const key = `${requirement.documentType}:${scope === 'site' ? 'site' : (productId ?? '-')}`;
  const candidates = sortNewestFirst(
    candidateDocuments(library, requirement.documentType, productId, marketCode),
  );

  const base = {
    key,
    requirement,
    productId: scope === 'site' ? null : productId,
    scope,
  };

  const current = candidates[0];
  if (!current) {
    return {
      ...base,
      outcome: 'missing',
      document: null,
      superseded: [],
      documentStatus: null,
      daysToExpiry: null,
      validityShortfallDays: requirement.minValidityDays,
      reason: outcomeReason('missing', requirement, null, null, requirement.minValidityDays),
    };
  }

  const remaining = daysToExpiry(current, asOf);
  const status = documentStatus(current, asOf);
  // A document with no expiry date always meets the validity window: it is
  // superseded by version control, not by the calendar.
  const shortfall =
    remaining === null ? 0 : Math.max(0, requirement.minValidityDays - Math.max(remaining, 0));

  let outcome: RequirementOutcome;
  if (status === 'expired') {
    outcome = 'expired';
  } else if (shortfall > 0) {
    outcome = 'insufficient_validity';
  } else if (status === 'expiring_30' || status === 'expiring_60') {
    outcome = 'expiring_soon';
  } else {
    outcome = 'satisfied';
  }

  return {
    ...base,
    outcome,
    document: current,
    superseded: candidates.slice(1),
    documentStatus: status,
    daysToExpiry: remaining,
    validityShortfallDays: shortfall,
    reason: outcomeReason(outcome, requirement, current, remaining, shortfall),
  };
}

/* ------------------------------------------------------------------ */
/* Readiness                                                           */
/* ------------------------------------------------------------------ */

const BLOCKING_OUTCOMES: RequirementOutcome[] = [
  'missing',
  'expired',
  'insufficient_validity',
];

export function isBlockingOutcome(outcome: RequirementOutcome): boolean {
  return BLOCKING_OUTCOMES.includes(outcome);
}

/**
 * Rolls individual requirement outcomes into one pack verdict.
 *
 *  blocked   at least one mandatory requirement cannot be met today
 *  gaps      only recommended requirements are unmet
 *  attention everything required is on file, but something expires soon
 *  ready     every requirement is satisfied with room to spare
 */
export function computeReadiness(results: RequirementResult[]): PackReadiness {
  if (results.length === 0) return 'ready';
  const mandatoryBlocked = results.some(
    (r) => r.requirement.mandatory && isBlockingOutcome(r.outcome),
  );
  if (mandatoryBlocked) return 'blocked';
  const recommendedBlocked = results.some(
    (r) => !r.requirement.mandatory && isBlockingOutcome(r.outcome),
  );
  if (recommendedBlocked) return 'gaps';
  if (results.some((r) => r.outcome === 'expiring_soon')) return 'attention';
  return 'ready';
}

/**
 * Where an enquiry sits on the desk. Human actions — classification, release,
 * despatch — take priority over the computed readiness, because they are
 * recorded facts rather than derived ones.
 */
export function computeStage(enquiry: Enquiry, readiness: PackReadiness): PipelineStage {
  if (!enquiry.classifiedAt || !enquiry.market || enquiry.productIds.length === 0) {
    return 'unclassified';
  }
  if (enquiry.sentAt) return 'sent';
  if (enquiry.review) return 'released';
  if (readiness === 'blocked' || readiness === 'gaps') return 'gaps_flagged';
  return 'awaiting_review';
}

/* ------------------------------------------------------------------ */
/* Pack assembly                                                       */
/* ------------------------------------------------------------------ */

function orderResults(results: RequirementResult[], productOrder: string[]): RequirementResult[] {
  return [...results].sort((a, b) => {
    const aProduct = a.productId ? productOrder.indexOf(a.productId) : -1;
    const bProduct = b.productId ? productOrder.indexOf(b.productId) : -1;
    if (aProduct !== bProduct) return aProduct - bProduct;
    return (
      DOCUMENT_TYPE_ORDER.indexOf(a.requirement.documentType) -
      DOCUMENT_TYPE_ORDER.indexOf(b.requirement.documentType)
    );
  });
}

export interface ComputePackInput {
  enquiry: Enquiry;
  market: Market | null;
  products: Product[];
  library: ControlledDocument[];
  asOf: string;
}

/**
 * The whole computation for one enquiry: expand the market rule pack across
 * every requested product, resolve each requirement, and roll the results up
 * into a readiness verdict and a despatch list.
 */
export function computePack({
  enquiry,
  market,
  products,
  library,
  asOf,
}: ComputePackInput): EnquiryPack {
  const productOrder = products.map((p) => p.id);
  const results: RequirementResult[] = [];

  if (market) {
    for (const requirement of market.requiredDocumentSet) {
      const scope = DOCUMENT_TYPE_SCOPE[requirement.documentType];
      if (scope === 'site') {
        results.push(resolveRequirement(requirement, library, null, market.code, asOf));
        continue;
      }
      for (const product of products) {
        results.push(resolveRequirement(requirement, library, product.id, market.code, asOf));
      }
    }
  }

  const ordered = orderResults(results, productOrder);
  const by = (outcome: RequirementOutcome) => ordered.filter((r) => r.outcome === outcome);

  const satisfied = by('satisfied');
  const expiringSoon = by('expiring_soon');
  const insufficient = by('insufficient_validity');
  const expired = by('expired');
  const missing = by('missing');

  // Anything on file goes into the pack, including documents flagged as
  // expiring soon — the reviewer decides whether to send or renew first.
  const seen = new Set<string>();
  const packDocuments: ControlledDocument[] = [];
  for (const result of ordered) {
    if (!result.document) continue;
    if (result.outcome === 'expired') continue;
    if (seen.has(result.document.id)) continue;
    seen.add(result.document.id);
    packDocuments.push(result.document);
  }

  const readiness = computeReadiness(ordered);
  const stage = computeStage(enquiry, readiness);

  return {
    enquiryId: enquiry.id,
    asOf,
    market,
    products,
    results: ordered,
    satisfied,
    expiringSoon,
    insufficient,
    expired,
    missing,
    packDocuments,
    readiness,
    stage,
    blockers: ordered.filter((r) => r.requirement.mandatory && isBlockingOutcome(r.outcome)),
    daysSinceReceived: daysBetween(enquiry.receivedAt, asOf),
    daysToDeadline: enquiry.deadline ? daysBetween(asOf, enquiry.deadline) : null,
    totalRequirements: ordered.length,
    satisfiedCount: satisfied.length,
    totalPages: packDocuments.reduce((sum, doc) => sum + doc.pages, 0),
    hasUnconfirmedRules: (market?.requiredDocumentSet ?? []).some(
      (r) => r.confirmationStatus === 'typical — confirm with RA before first use',
    ),
  };
}
