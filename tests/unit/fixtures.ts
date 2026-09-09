import type {
  ConfirmationStatus,
  ControlledDocument,
  DocumentType,
  Enquiry,
  Market,
  MarketDocumentRequirement,
  Product,
} from '@/lib/types';
import { addDays } from '@/lib/engine/dates';

/**
 * Hermetic fixtures. Unit tests build their own library and rule pack so they
 * assert the engine's behaviour rather than the contents of the seed data.
 */

/** Fixed reference date for every test in the suite. */
export const TODAY = '2026-06-15';

/** An ISO date `offset` days from TODAY. */
export const on = (offset: number): string => addDays(TODAY, offset);

let seq = 0;

export function doc(overrides: Partial<ControlledDocument> & { type: DocumentType }): ControlledDocument {
  seq += 1;
  return {
    id: `fx-${seq}`,
    title: `${overrides.type} fixture`,
    productId: null,
    market: null,
    issuingAuthority: 'Fixture Authority',
    issueDate: on(-365),
    expiryDate: on(365),
    version: '1.0',
    fileRef: `/controlled/fx-${seq}.pdf`,
    pages: 2,
    ...overrides,
  };
}

export function requirement(
  type: DocumentType,
  overrides: Partial<MarketDocumentRequirement> = {},
): MarketDocumentRequirement {
  return {
    documentType: type,
    mandatory: true,
    minValidityDays: 0,
    confirmationStatus: 'typical — confirm with RA before first use' as ConfirmationStatus,
    note: 'Fixture requirement.',
    ...overrides,
  };
}

export function market(
  requiredDocumentSet: MarketDocumentRequirement[],
  overrides: Partial<Market> = {},
): Market {
  return {
    code: 'XX',
    country: 'Testland',
    region: 'East Africa',
    regulator: 'Fixture Regulatory Authority',
    regulatorAbbrev: 'FRA',
    channelNote: 'Fixture channel.',
    legalisationNote: 'Fixture legalisation.',
    requiredDocumentSet,
    ...overrides,
  };
}

export function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 'fx-product',
    inn: 'Fixturamol',
    dosageForm: 'Tablet',
    strength: '100 mg',
    category: 'Analgesic / antipyretic',
    line: 'Oral solids',
    code: 'FX-001',
    shelfLifeMonths: 24,
    ...overrides,
  };
}

export function enquiry(overrides: Partial<Enquiry> = {}): Enquiry {
  return {
    id: 'fx-enquiry',
    reference: 'KPE/ENQ/9999',
    receivedAt: on(-3),
    buyerName: 'Fixture Buyer',
    buyerCompany: 'Fixture Imports Ltd',
    buyerEmail: 'buyer@fixture.test',
    buyerType: 'Distributor',
    market: 'XX',
    productIds: ['fx-product'],
    urgency: 'Routine',
    deadline: null,
    assignedTo: 'Anjali Deshmukh',
    classifiedAt: on(-2),
    review: null,
    sentAt: null,
    subject: 'Fixture enquiry',
    body: 'Fixture body.',
    draft: null,
    ...overrides,
  };
}
