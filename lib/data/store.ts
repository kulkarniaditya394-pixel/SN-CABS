import type { ControlledDocument, Enquiry, EnquiryPack } from '@/lib/types';
import { computePack } from '@/lib/engine/pack';
import { renderTemplateDraft } from '@/lib/engine/draft';
import { todayIso } from '@/lib/engine/dates';
import { DOCUMENTS } from './documents';
import { ENQUIRIES } from './enquiries';
import { MARKET_BY_CODE } from './markets';
import { PRODUCT_BY_ID } from './products';
import { SEED_TODAY } from './clock';

/**
 * The data layer.
 *
 * Backed by the seeded arrays in this directory and held in module state, so
 * edits made during a session persist until the server restarts. Every read
 * and write goes through the functions below and none of them leak the
 * underlying arrays, so swapping in a real database later is a change to this
 * file alone — the rule engine takes plain objects and knows nothing about
 * where they came from.
 */

interface Store {
  enquiries: Enquiry[];
  documents: ControlledDocument[];
  nextRef: number;
}

// Next.js reloads modules on every edit in development; keeping the store on
// globalThis stops a hot reload from wiping work in progress.
const globalRef = globalThis as unknown as { __dossierStore?: Store };

function seed(): Store {
  const enquiries = ENQUIRIES.map((e) => ({ ...e }));
  const documents = DOCUMENTS.map((d) => ({ ...d }));

  // Enquiries that have been released or sent carry the text that went out.
  for (const enquiry of enquiries) {
    if (!enquiry.review && !enquiry.sentAt) continue;
    enquiry.draft = renderTemplateDraft(
      enquiry,
      buildPack(enquiry, documents, enquiry.sentAt ?? enquiry.review?.releasedAt ?? SEED_TODAY),
    );
  }

  const highest = enquiries.reduce((max, e) => {
    const n = Number(e.reference.split('/').pop());
    return Number.isFinite(n) && n > max ? n : max;
  }, 0);

  return { enquiries, documents, nextRef: highest + 1 };
}

function buildPack(
  enquiry: Enquiry,
  documents: ControlledDocument[],
  asOf: string,
): EnquiryPack {
  return computePack({
    enquiry,
    market: enquiry.market ? (MARKET_BY_CODE.get(enquiry.market) ?? null) : null,
    products: enquiry.productIds
      .map((id) => PRODUCT_BY_ID.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    library: documents,
    asOf,
  });
}

function store(): Store {
  if (!globalRef.__dossierStore) {
    globalRef.__dossierStore = seed();
  }
  return globalRef.__dossierStore;
}

/** Today, as the desk sees it. Every screen computes against this one date. */
export function asOfDate(): string {
  return todayIso();
}

/* ------------------------------------------------------------------ */
/* Reads                                                               */
/* ------------------------------------------------------------------ */

export function listEnquiries(): Enquiry[] {
  return store().enquiries.map((e) => ({ ...e }));
}

export function getEnquiry(id: string): Enquiry | null {
  const found = store().enquiries.find((e) => e.id === id);
  return found ? { ...found } : null;
}

export function listDocuments(): ControlledDocument[] {
  return store().documents.map((d) => ({ ...d }));
}

/** Computes the pack for one enquiry against the live library. */
export function packFor(enquiry: Enquiry, asOf: string = asOfDate()): EnquiryPack {
  return buildPack(enquiry, store().documents, asOf);
}

/** Every enquiry with its computed pack, newest first. */
export function listEnquiriesWithPacks(
  asOf: string = asOfDate(),
): { enquiry: Enquiry; pack: EnquiryPack }[] {
  return listEnquiries()
    .map((enquiry) => ({ enquiry, pack: packFor(enquiry, asOf) }))
    .sort((a, b) => {
      if (a.enquiry.receivedAt !== b.enquiry.receivedAt) {
        return a.enquiry.receivedAt < b.enquiry.receivedAt ? 1 : -1;
      }
      return a.enquiry.reference < b.enquiry.reference ? 1 : -1;
    });
}

/* ------------------------------------------------------------------ */
/* Writes                                                              */
/* ------------------------------------------------------------------ */

export interface NewEnquiryInput {
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  buyerType: Enquiry['buyerType'];
  market: string;
  productIds: string[];
  urgency: Enquiry['urgency'];
  deadline: string | null;
  assignedTo: string;
  subject: string;
  body: string;
}

export function createEnquiry(input: NewEnquiryInput): Enquiry {
  const s = store();
  const today = asOfDate();
  const enquiry: Enquiry = {
    id: `e-${s.nextRef}`,
    reference: `KPE/ENQ/${String(s.nextRef).padStart(4, '0')}`,
    receivedAt: today,
    buyerName: input.buyerName,
    buyerCompany: input.buyerCompany,
    buyerEmail: input.buyerEmail,
    buyerType: input.buyerType,
    market: input.market,
    productIds: input.productIds,
    urgency: input.urgency,
    deadline: input.deadline,
    assignedTo: input.assignedTo,
    classifiedAt: today,
    review: null,
    sentAt: null,
    subject: input.subject,
    body: input.body,
    draft: null,
  };
  s.nextRef += 1;
  s.enquiries.push(enquiry);
  return { ...enquiry };
}

function mutate(id: string, patch: (enquiry: Enquiry) => void): Enquiry | null {
  const found = store().enquiries.find((e) => e.id === id);
  if (!found) return null;
  patch(found);
  return { ...found };
}

export function saveDraft(id: string, draft: string): Enquiry | null {
  return mutate(id, (e) => {
    e.draft = draft;
  });
}

/**
 * Records a human release. Nothing in DOSSIER sends on its own: release is the
 * point at which a named reviewer takes responsibility for the pack.
 */
export function releaseEnquiry(id: string, releasedBy: string, note: string): Enquiry | null {
  return mutate(id, (e) => {
    e.review = { releasedBy, releasedAt: asOfDate(), note };
  });
}

export function withdrawRelease(id: string): Enquiry | null {
  return mutate(id, (e) => {
    e.review = null;
    e.sentAt = null;
  });
}

/** Marks a released pack as despatched. Refuses if it has not been released. */
export function markSent(id: string): Enquiry | null {
  const found = store().enquiries.find((e) => e.id === id);
  if (!found || !found.review) return null;
  found.sentAt = asOfDate();
  return { ...found };
}

/** Sets the market and products on an enquiry that arrived unclassified. */
export function classifyEnquiry(
  id: string,
  market: string,
  productIds: string[],
): Enquiry | null {
  return mutate(id, (e) => {
    e.market = market;
    e.productIds = productIds;
    e.classifiedAt = asOfDate();
  });
}
