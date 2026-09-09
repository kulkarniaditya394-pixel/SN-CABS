import type { ControlledDocument, DocumentType } from '@/lib/types';
import { PRODUCT_BY_ID } from './products';
import { MARKET_BY_CODE } from './markets';
import { seedDate } from './clock';

const GUJ_FDA = 'Food and Drug Control Administration, Government of Gujarat';
const QC = 'Kalyx Quality Control, Ankleshwar';
const STABILITY_CELL = 'Kalyx Stability Cell, Ankleshwar';
const QA = 'Kalyx Quality Assurance, Ankleshwar';
const EHS = 'Kalyx EHS, Ankleshwar';
const RA = 'Kalyx Regulatory Affairs, Ankleshwar';

const AUTHORITY: Record<DocumentType, string> = {
  GMP_CERTIFICATE: GUJ_FDA,
  COPP: GUJ_FDA,
  FREE_SALE_CERT: GUJ_FDA,
  COA: QC,
  STABILITY_SUMMARY: STABILITY_CELL,
  SPEC_SHEET: QA,
  MSDS: EHS,
  ARTWORK: RA,
};

const PAGES: Record<DocumentType, number> = {
  GMP_CERTIFICATE: 2,
  COPP: 3,
  FREE_SALE_CERT: 2,
  COA: 4,
  STABILITY_SUMMARY: 18,
  SPEC_SHEET: 6,
  MSDS: 9,
  ARTWORK: 5,
};

const PREFIX: Record<DocumentType, string> = {
  GMP_CERTIFICATE: 'GMP',
  COPP: 'COPP',
  FREE_SALE_CERT: 'FSC',
  COA: 'COA',
  STABILITY_SUMMARY: 'STB',
  SPEC_SHEET: 'SPC',
  MSDS: 'SDS',
  ARTWORK: 'ART',
};

const docs: ControlledDocument[] = [];
let counter = 0;

function push(
  type: DocumentType,
  productId: string | null,
  market: string | null,
  title: string,
  issueOffset: number,
  expiryOffset: number | null,
  version: string,
): void {
  counter += 1;
  const product = productId ? PRODUCT_BY_ID.get(productId) : undefined;
  const codePart = product ? product.code : 'SITE';
  const marketPart = market ? `-${market}` : '';
  const id = `d-${String(counter).padStart(3, '0')}`;
  docs.push({
    id,
    type,
    title,
    productId,
    market,
    issuingAuthority: AUTHORITY[type],
    issueDate: seedDate(issueOffset),
    expiryDate: expiryOffset === null ? null : seedDate(expiryOffset),
    version,
    fileRef: `/controlled/${PREFIX[type]}/${PREFIX[type]}-${codePart}${marketPart}-v${version}.pdf`,
    pages: PAGES[type],
  });
}

/* ------------------------------------------------------------------ */
/* Site-level: GMP certificate series                                  */
/* ------------------------------------------------------------------ */

// Three issues of the same certificate. Only version 3.0 is current; the rule
// engine ignores 1.0 and 2.0 because a newer issue of the same series exists.
push(
  'GMP_CERTIFICATE',
  null,
  null,
  'WHO-GMP Certificate — Plot 214/A, GIDC Ankleshwar',
  -1610,
  -880,
  '1.0',
);
push(
  'GMP_CERTIFICATE',
  null,
  null,
  'WHO-GMP Certificate — Plot 214/A, GIDC Ankleshwar',
  -905,
  -42,
  '2.0',
);
push(
  'GMP_CERTIFICATE',
  null,
  null,
  'WHO-GMP Certificate — Plot 214/A, GIDC Ankleshwar',
  -196,
  534,
  '3.0',
);

/* ------------------------------------------------------------------ */
/* Product-level documents                                             */
/* ------------------------------------------------------------------ */

interface ProductDocSpec {
  /** [issueOffset, expiryOffset, version] — several entries make a series. */
  coa: [number, number, string][];
  stability: [number, number, string] | null;
  spec: [number, string] | null;
  msds: [number, number, string] | null;
  fsc: [number, number, string] | null;
}

/**
 * Per-product document holdings. The variation here is the real state of the
 * library: some products are fully papered, others are waiting on a renewal.
 */
const PRODUCT_DOCS: Record<string, ProductDocSpec> = {
  'p-paracetamol-500': {
    coa: [
      [-410, -45, '2.0'],
      [-96, 269, '2.1'],
    ],
    stability: [-330, 761, '3.0'],
    spec: [-512, '5.2'],
    msds: [-288, 802, '2.0'],
    fsc: [-180, 415, '4.0'],
  },
  'p-amoxicillin-500': {
    // CoA renewal is due: 22 days of validity left.
    coa: [[-343, 22, '3.1']],
    stability: [-402, 328, '2.1'],
    spec: [-430, '4.0'],
    msds: [-310, 420, '1.3'],
    fsc: [-215, 150, '3.0'],
  },
  'p-metformin-500': {
    coa: [[-120, 301, '2.4']],
    stability: [-365, 640, '2.0'],
    spec: [-398, '3.1'],
    msds: [-260, 470, '1.1'],
    // Free sale certificate lapsed a fortnight ago and has not been re-applied for.
    fsc: [-560, -15, '2.0'],
  },
  'p-azithromycin-500': {
    coa: [[-198, 48, '1.9']],
    stability: [-288, 512, '2.2'],
    spec: [-350, '3.0'],
    msds: [-240, 610, '1.0'],
    fsc: [-190, 224, '2.1'],
  },
  'p-cefixime-200': {
    coa: [[-134, 187, '2.0']],
    stability: [-310, 455, '1.4'],
    spec: [-322, '2.2'],
    // No safety data sheet has ever been raised for this product.
    msds: null,
    fsc: [-205, 265, '1.2'],
  },
  'p-ibuprofen-susp': {
    coa: [[-142, 95, '3.0']],
    // Stability summary runs out inside the quarter.
    stability: [-640, 74, '1.8'],
    spec: [-410, '2.0'],
    msds: [-330, 380, '1.2'],
    // Valid, but only 75 days — short of what several markets expect.
    fsc: [-395, 75, '2.2'],
  },
  'p-ofloxacin-ornidazole': {
    // The current CoA lapsed six weeks ago; retest is scheduled.
    coa: [
      [-770, -395, '1.0'],
      [-425, -41, '2.0'],
    ],
    stability: [-350, 590, '1.5'],
    spec: [-380, '2.1'],
    msds: [-300, 505, '1.0'],
    fsc: [-240, 261, '1.4'],
  },
  'p-ceftriaxone-1g': {
    coa: [[-88, 133, '4.2']],
    stability: [-250, 700, '3.1'],
    spec: [-300, '4.0'],
    msds: [-215, 545, '2.0'],
    // 105 days left: enough for Kenya, well short of the Kazakhstan window.
    fsc: [-290, 105, '3.0'],
  },
  'p-domperidone-susp': {
    coa: [[-165, 58, '2.2']],
    stability: [-300, 480, '1.9'],
    spec: [-345, '2.0'],
    msds: [-280, 430, '1.1'],
    fsc: [-160, 312, '2.0'],
  },
  'p-montelukast-10': {
    // Version 1.0 runs longer than 2.0, but 2.0 supersedes it and is what
    // would actually be sent.
    coa: [
      [-404, 705, '1.0'],
      [-62, 25, '2.0'],
    ],
    stability: [-290, 560, '1.6'],
    spec: [-315, '1.4'],
    msds: [-250, 500, '1.0'],
    fsc: [-175, 340, '1.1'],
  },
};

for (const product of PRODUCT_BY_ID.values()) {
  const spec = PRODUCT_DOCS[product.id];
  if (!spec) continue;
  const name = `${product.inn} ${product.dosageForm} ${product.strength}`;

  for (const [issue, expiry, version] of spec.coa) {
    push('COA', product.id, null, `Certificate of Analysis — ${name}`, issue, expiry, version);
  }
  if (spec.stability) {
    const [issue, expiry, version] = spec.stability;
    push(
      'STABILITY_SUMMARY',
      product.id,
      null,
      `Stability Study Summary (Zone IVb) — ${name}`,
      issue,
      expiry,
      version,
    );
  }
  if (spec.spec) {
    const [issue, version] = spec.spec;
    push(
      'SPEC_SHEET',
      product.id,
      null,
      `Finished Product Specification — ${name}`,
      issue,
      null,
      version,
    );
  }
  if (spec.msds) {
    const [issue, expiry, version] = spec.msds;
    push('MSDS', product.id, null, `Safety Data Sheet — ${name}`, issue, expiry, version);
  }
  if (spec.fsc) {
    const [issue, expiry, version] = spec.fsc;
    push(
      'FREE_SALE_CERT',
      product.id,
      null,
      `Certificate of Free Sale — ${name}`,
      issue,
      expiry,
      version,
    );
  }
}

/* ------------------------------------------------------------------ */
/* Destination-specific documents                                      */
/* ------------------------------------------------------------------ */

/** [productId, marketCode, issueOffset, expiryOffset, version] */
type MarketDocRow = [string, string, number, number, string];

const COPPS: MarketDocRow[] = [
  // Kenya — the most heavily papered market on the desk.
  ['p-paracetamol-500', 'KE', -300, 430, '2.0'],
  ['p-amoxicillin-500', 'KE', -280, 450, '1.0'],
  ['p-metformin-500', 'KE', -265, 465, '1.0'],
  ['p-azithromycin-500', 'KE', -240, 490, '1.0'],
  ['p-cefixime-200', 'KE', -520, 210, '1.0'],
  ['p-ibuprofen-susp', 'KE', -600, 130, '1.0'],
  ['p-ofloxacin-ornidazole', 'KE', -410, 320, '1.0'],
  ['p-ceftriaxone-1g', 'KE', -190, 540, '2.0'],
  // Nigeria.
  ['p-paracetamol-500', 'NG', -250, 480, '2.0'],
  ['p-amoxicillin-500', 'NG', -230, 500, '1.0'],
  ['p-metformin-500', 'NG', -220, 510, '1.0'],
  ['p-azithromycin-500', 'NG', -640, 90, '1.0'],
  ['p-ceftriaxone-1g', 'NG', -150, 580, '1.0'],
  // Tanzania.
  ['p-paracetamol-500', 'TZ', -320, 410, '1.0'],
  ['p-amoxicillin-500', 'TZ', -300, 430, '1.0'],
  ['p-metformin-500', 'TZ', -290, 440, '1.0'],
  ['p-ibuprofen-susp', 'TZ', -270, 460, '1.0'],
  ['p-domperidone-susp', 'TZ', -255, 200, '1.0'],
  // Vietnam.
  ['p-paracetamol-500', 'VN', -210, 520, '2.0'],
  ['p-azithromycin-500', 'VN', -180, 550, '1.0'],
  ['p-ceftriaxone-1g', 'VN', -160, 570, '1.0'],
  // Consularised 20 months ago; 150 days left against a 270-day expectation.
  ['p-montelukast-10', 'VN', -580, 150, '1.0'],
  // Philippines.
  ['p-paracetamol-500', 'PH', -275, 455, '1.0'],
  ['p-amoxicillin-500', 'PH', -260, 470, '1.0'],
  ['p-cefixime-200', 'PH', -245, 485, '1.0'],
  ['p-ofloxacin-ornidazole', 'PH', -235, 495, '1.0'],
  // Uzbekistan.
  ['p-paracetamol-500', 'UZ', -195, 535, '1.0'],
  ['p-metformin-500', 'UZ', -185, 545, '1.0'],
  ['p-azithromycin-500', 'UZ', -700, -12, '1.0'],
  // Kazakhstan.
  ['p-paracetamol-500', 'KZ', -170, 560, '2.0'],
  ['p-metformin-500', 'KZ', -140, 590, '1.0'],
  ['p-ceftriaxone-1g', 'KZ', -130, 600, '1.0'],
  // Peru.
  ['p-paracetamol-500', 'PE', -125, 605, '1.0'],
  ['p-metformin-500', 'PE', -115, 615, '1.0'],
  ['p-montelukast-10', 'PE', -110, 620, '1.0'],
  // Guatemala.
  ['p-paracetamol-500', 'GT', -290, 440, '1.0'],
  ['p-amoxicillin-500', 'GT', -285, 445, '1.0'],
  // Myanmar.
  ['p-paracetamol-500', 'MM', -305, 425, '1.0'],
  ['p-amoxicillin-500', 'MM', -295, 435, '1.0'],
  ['p-cefixime-200', 'MM', -282, 448, '1.0'],
  // Sri Lanka.
  ['p-paracetamol-500', 'LK', -260, 470, '1.0'],
  ['p-amoxicillin-500', 'LK', -250, 480, '1.0'],
  ['p-metformin-500', 'LK', -240, 490, '1.0'],
  ['p-ibuprofen-susp', 'LK', -230, 500, '1.0'],
  ['p-domperidone-susp', 'LK', -225, 505, '1.0'],
  ['p-ofloxacin-ornidazole', 'LK', -215, 515, '1.0'],
];

for (const [productId, market, issue, expiry, version] of COPPS) {
  const product = PRODUCT_BY_ID.get(productId);
  const country = MARKET_BY_CODE.get(market)?.country ?? market;
  if (!product) continue;
  push(
    'COPP',
    productId,
    market,
    `Certificate of Pharmaceutical Product (${country}) — ${product.inn} ${product.dosageForm} ${product.strength}`,
    issue,
    expiry,
    version,
  );
}

/** Labelling approvals, held only where a registration file has been opened. */
const ARTWORKS: MarketDocRow[] = [
  ['p-paracetamol-500', 'NG', -240, 660, '3.0'],
  ['p-amoxicillin-500', 'NG', -225, 675, '2.0'],
  ['p-metformin-500', 'NG', -210, 690, '2.0'],
  ['p-paracetamol-500', 'KE', -300, 600, '2.0'],
  ['p-amoxicillin-500', 'KE', -290, 610, '1.0'],
  ['p-paracetamol-500', 'KZ', -160, 740, '1.0'],
  ['p-paracetamol-500', 'VN', -205, 695, '2.0'],
  ['p-azithromycin-500', 'VN', -175, 725, '1.0'],
];

for (const [productId, market, issue, expiry, version] of ARTWORKS) {
  const product = PRODUCT_BY_ID.get(productId);
  const country = MARKET_BY_CODE.get(market)?.country ?? market;
  if (!product) continue;
  push(
    'ARTWORK',
    productId,
    market,
    `Approved Artwork (${country}) — ${product.inn} ${product.dosageForm} ${product.strength}`,
    issue,
    expiry,
    version,
  );
}

export const DOCUMENTS: ControlledDocument[] = docs;
export const DOCUMENT_BY_ID = new Map(DOCUMENTS.map((d) => [d.id, d]));
