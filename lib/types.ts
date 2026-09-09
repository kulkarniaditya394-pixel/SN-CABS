/**
 * DOSSIER domain types.
 *
 * Everything here describes facts the deterministic layer reasons about: which
 * documents exist, when they expire, and what each export market expects to
 * see. No part of this model depends on a language model.
 */

/* ------------------------------------------------------------------ */
/* Documents                                                           */
/* ------------------------------------------------------------------ */

export type DocumentType =
  | 'GMP_CERTIFICATE'
  | 'COPP'
  | 'COA'
  | 'STABILITY_SUMMARY'
  | 'FREE_SALE_CERT'
  | 'MSDS'
  | 'SPEC_SHEET'
  | 'ARTWORK';

/**
 * How a document is addressed.
 *  - site           one document covers the whole manufacturing site
 *  - product        one document per product, valid for every destination
 *  - product_market one document per product per destination country
 */
export type DocumentScope = 'site' | 'product' | 'product_market';

export const DOCUMENT_TYPE_SCOPE: Record<DocumentType, DocumentScope> = {
  GMP_CERTIFICATE: 'site',
  COPP: 'product_market',
  COA: 'product',
  STABILITY_SUMMARY: 'product',
  FREE_SALE_CERT: 'product',
  MSDS: 'product',
  SPEC_SHEET: 'product',
  ARTWORK: 'product_market',
};

export const DOCUMENT_TYPE_LABEL: Record<DocumentType, string> = {
  GMP_CERTIFICATE: 'GMP Certificate',
  COPP: 'Certificate of Pharmaceutical Product',
  COA: 'Certificate of Analysis',
  STABILITY_SUMMARY: 'Stability Study Summary',
  FREE_SALE_CERT: 'Free Sale Certificate',
  MSDS: 'Material Safety Data Sheet',
  SPEC_SHEET: 'Product Specification Sheet',
  ARTWORK: 'Artwork / Labelling Approval',
};

export const DOCUMENT_TYPE_SHORT: Record<DocumentType, string> = {
  GMP_CERTIFICATE: 'GMP',
  COPP: 'CoPP',
  COA: 'CoA',
  STABILITY_SUMMARY: 'Stability',
  FREE_SALE_CERT: 'FSC',
  MSDS: 'MSDS',
  SPEC_SHEET: 'Spec',
  ARTWORK: 'Artwork',
};

export const DOCUMENT_TYPE_ORDER: DocumentType[] = [
  'GMP_CERTIFICATE',
  'COPP',
  'FREE_SALE_CERT',
  'COA',
  'STABILITY_SUMMARY',
  'SPEC_SHEET',
  'MSDS',
  'ARTWORK',
];

export interface ControlledDocument {
  id: string;
  type: DocumentType;
  title: string;
  /** null for site-level documents such as the GMP certificate. */
  productId: string | null;
  /** ISO-3166 alpha-2 of the destination, or null when universal. */
  market: string | null;
  issuingAuthority: string;
  /** ISO date, YYYY-MM-DD. */
  issueDate: string;
  /** ISO date, or null for documents controlled by version rather than date. */
  expiryDate: string | null;
  /** Dotted version, compared numerically segment by segment. */
  version: string;
  fileRef: string;
  pages: number;
}

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

export type DosageForm =
  | 'Tablet'
  | 'Capsule'
  | 'Oral suspension'
  | 'Sterile powder for injection';

export type ProductCategory =
  | 'Analgesic / antipyretic'
  | 'Anti-infective'
  | 'Antidiabetic'
  | 'Gastrointestinal'
  | 'Respiratory';

export type ManufacturingLine = 'Oral solids' | 'Oral liquids' | 'Sterile injectables';

export interface Product {
  id: string;
  /** International Non-proprietary Name as it appears on the label. */
  inn: string;
  dosageForm: DosageForm;
  strength: string;
  category: ProductCategory;
  line: ManufacturingLine;
  /** Kalyx internal product code used on the pack and in the CoA. */
  code: string;
  shelfLifeMonths: number;
}

/* ------------------------------------------------------------------ */
/* Markets                                                             */
/* ------------------------------------------------------------------ */

export type Region =
  | 'East Africa'
  | 'West Africa'
  | 'Southeast Asia'
  | 'South Asia'
  | 'Central Asia & CIS'
  | 'Latin America';

/**
 * Every requirement carries its own confirmation status. Kalyx rule packs
 * record what these authorities have asked for in previous submissions;
 * regulatory affairs confirms a set before it is used for a market for the
 * first time.
 */
export type ConfirmationStatus =
  | 'typical — confirm with RA before first use'
  | 'confirmed by RA';

export interface MarketDocumentRequirement {
  documentType: DocumentType;
  /** Mandatory requirements block release; recommended ones raise a gap. */
  mandatory: boolean;
  /**
   * Minimum remaining validity, in days, this authority expects at the moment
   * the pack is sent. 0 means the document only has to be unexpired.
   */
  minValidityDays: number;
  confirmationStatus: ConfirmationStatus;
  note: string;
}

export interface Market {
  /** ISO-3166 alpha-2. */
  code: string;
  country: string;
  region: Region;
  regulator: string;
  regulatorAbbrev: string;
  /** How enquiries from this market usually arrive at the export desk. */
  channelNote: string;
  legalisationNote: string;
  requiredDocumentSet: MarketDocumentRequirement[];
}

/* ------------------------------------------------------------------ */
/* Enquiries                                                           */
/* ------------------------------------------------------------------ */

export type BuyerType = 'Distributor' | 'Tender agent' | 'Direct / hospital group';

export type Urgency = 'Routine' | 'Priority' | 'Tender deadline';

export interface ReviewRelease {
  releasedBy: string;
  /** ISO date, YYYY-MM-DD. */
  releasedAt: string;
  note: string;
}

export interface Enquiry {
  id: string;
  reference: string;
  /** ISO date, YYYY-MM-DD. */
  receivedAt: string;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  buyerType: BuyerType;
  /** Market code, or null while the enquiry is still unclassified. */
  market: string | null;
  productIds: string[];
  urgency: Urgency;
  /** ISO date the buyer's tender or purchase window closes. */
  deadline: string | null;
  assignedTo: string;
  /** ISO date the export desk finished classifying, or null. */
  classifiedAt: string | null;
  review: ReviewRelease | null;
  /** ISO date the released pack went out. */
  sentAt: string | null;
  subject: string;
  body: string;
  /** Draft reply held against the enquiry once one has been generated. */
  draft: string | null;
}

/* ------------------------------------------------------------------ */
/* Computed pack                                                       */
/* ------------------------------------------------------------------ */

/** Health of a single document at a point in time. */
export type DocumentStatus = 'valid' | 'expiring_60' | 'expiring_30' | 'expired';

/** Result of testing one market requirement against the library. */
export type RequirementOutcome =
  | 'satisfied'
  | 'expiring_soon'
  | 'insufficient_validity'
  | 'expired'
  | 'missing';

export interface RequirementResult {
  /** Stable key: documentType + scope + product. */
  key: string;
  requirement: MarketDocumentRequirement;
  /** null for site-level requirements. */
  productId: string | null;
  scope: DocumentScope;
  outcome: RequirementOutcome;
  /** The latest-version document tested, if one exists. */
  document: ControlledDocument | null;
  /** Older versions in the same series, newest first. */
  superseded: ControlledDocument[];
  documentStatus: DocumentStatus | null;
  /** Days until expiry; negative once expired, null when there is no expiry. */
  daysToExpiry: number | null;
  /** Shortfall in days against minValidityDays; 0 when the window is met. */
  validityShortfallDays: number;
  /** Plain sentence stating the computed fact. Never model-authored. */
  reason: string;
}

export type PackReadiness = 'ready' | 'attention' | 'gaps' | 'blocked';

export type PipelineStage =
  | 'unclassified'
  | 'awaiting_review'
  | 'gaps_flagged'
  | 'released'
  | 'sent';

export interface EnquiryPack {
  enquiryId: string;
  /** The date the pack was computed against. */
  asOf: string;
  market: Market | null;
  products: Product[];
  results: RequirementResult[];
  satisfied: RequirementResult[];
  expiringSoon: RequirementResult[];
  insufficient: RequirementResult[];
  expired: RequirementResult[];
  missing: RequirementResult[];
  /** Distinct documents that would go into the outgoing pack. */
  packDocuments: ControlledDocument[];
  readiness: PackReadiness;
  stage: PipelineStage;
  /** Requirements that must be resolved before the pack can be released. */
  blockers: RequirementResult[];
  daysSinceReceived: number;
  /** Days until the buyer deadline; null when none was given. */
  daysToDeadline: number | null;
  totalRequirements: number;
  satisfiedCount: number;
  totalPages: number;
  /** True when any requirement in the set is still awaiting RA confirmation. */
  hasUnconfirmedRules: boolean;
}
