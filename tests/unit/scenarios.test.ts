import { describe, expect, it } from 'vitest';
import type { DocumentType, EnquiryPack, RequirementOutcome } from '@/lib/types';
import { computePack } from '@/lib/engine/pack';
import { SEED_TODAY } from '@/lib/data/clock';
import { DOCUMENTS } from '@/lib/data/documents';
import { MARKET_BY_CODE } from '@/lib/data/markets';
import { PRODUCT_BY_ID } from '@/lib/data/products';
import { ENQUIRIES } from '@/lib/data/enquiries';
import { enquiry as fixtureEnquiry } from './fixtures';

/**
 * End-to-end scenarios against the real rule packs and the real document
 * library, evaluated on the day the library is seeded for. These are the cases
 * the export desk actually meets: a clean pack, a lapsed certificate, a
 * certificate that is fine for one country and short for the next.
 */

function packFor(marketCode: string, productIds: string[]): EnquiryPack {
  return computePack({
    enquiry: fixtureEnquiry({ market: marketCode, productIds }),
    market: MARKET_BY_CODE.get(marketCode) ?? null,
    products: productIds
      .map((id) => PRODUCT_BY_ID.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    library: DOCUMENTS,
    asOf: SEED_TODAY,
  });
}

function outcomeOf(
  pack: EnquiryPack,
  type: DocumentType,
  productId?: string,
): RequirementOutcome | undefined {
  return pack.results.find(
    (r) => r.requirement.documentType === type && (!productId || r.productId === productId),
  )?.outcome;
}

describe('scenario 1 — Kenya, Paracetamol: the clean case', () => {
  const pack = packFor('KE', ['p-paracetamol-500']);

  it('is ready to release', () => {
    expect(pack.readiness).toBe('ready');
  });

  it('has no blockers', () => {
    expect(pack.blockers).toHaveLength(0);
  });

  it('assembles the whole set into the despatch list', () => {
    expect(pack.packDocuments).toHaveLength(pack.totalRequirements);
  });

  it('uses the current GMP certificate, not a superseded issue', () => {
    const gmp = pack.results.find((r) => r.requirement.documentType === 'GMP_CERTIFICATE');
    expect(gmp?.document?.version).toBe('3.0');
    expect(gmp?.superseded).toHaveLength(2);
  });
});

describe('scenario 2 — Kenya, Amoxicillin: CoA short of the PPB window', () => {
  const pack = packFor('KE', ['p-amoxicillin-500']);

  it('is blocked', () => {
    expect(pack.readiness).toBe('blocked');
  });

  it('blocks on the Certificate of Analysis alone', () => {
    expect(pack.blockers.map((b) => b.requirement.documentType)).toEqual(['COA']);
  });

  it('records the shortfall rather than calling the document expired', () => {
    const coa = pack.results.find((r) => r.requirement.documentType === 'COA');
    expect(coa?.outcome).toBe('insufficient_validity');
    expect(coa?.validityShortfallDays).toBe(38);
  });
});

describe('scenario 3 — Kenya, Cefixime: only a recommended document is missing', () => {
  const pack = packFor('KE', ['p-cefixime-200']);

  it('shows gaps without being blocked', () => {
    expect(pack.readiness).toBe('gaps');
  });

  it('has no mandatory blockers', () => {
    expect(pack.blockers).toHaveLength(0);
  });

  it('identifies the artwork approval as the gap', () => {
    expect(pack.missing.map((m) => m.requirement.documentType)).toEqual(['ARTWORK']);
  });
});

describe('scenario 4 — Nigeria, Paracetamol: the fully papered market', () => {
  const pack = packFor('NG', ['p-paracetamol-500']);

  it('is ready even against the twelve-month NAFDAC windows', () => {
    expect(pack.readiness).toBe('ready');
  });

  it('satisfies every one of the eight NAFDAC requirements', () => {
    expect(pack.satisfiedCount).toBe(8);
  });
});

describe('scenario 5 — Nigeria, Azithromycin and Amoxicillin: several failures at once', () => {
  const pack = packFor('NG', ['p-azithromycin-500', 'p-amoxicillin-500']);

  it('is blocked', () => {
    expect(pack.readiness).toBe('blocked');
  });

  it('expands the rule pack across both products', () => {
    expect(pack.totalRequirements).toBe(15);
  });

  it('blocks on the Azithromycin CoPP being short of the twelve-month window', () => {
    expect(outcomeOf(pack, 'COPP', 'p-azithromycin-500')).toBe('insufficient_validity');
  });

  it('blocks on the missing Azithromycin artwork', () => {
    expect(outcomeOf(pack, 'ARTWORK', 'p-azithromycin-500')).toBe('missing');
  });

  it('blocks on the Amoxicillin free sale certificate being short', () => {
    expect(outcomeOf(pack, 'FREE_SALE_CERT', 'p-amoxicillin-500')).toBe('insufficient_validity');
  });

  it('still passes the shared site GMP certificate', () => {
    expect(outcomeOf(pack, 'GMP_CERTIFICATE')).toBe('satisfied');
  });
});

describe('scenario 6 — Tanzania, Paracetamol: a clean second East African market', () => {
  const pack = packFor('TZ', ['p-paracetamol-500']);

  it('is ready', () => {
    expect(pack.readiness).toBe('ready');
  });

  it('applies the shorter TMDA rule pack', () => {
    expect(pack.totalRequirements).toBe(6);
  });
});

describe('scenario 7 — Tanzania, Metformin: a lapsed free sale certificate, recommended only', () => {
  const pack = packFor('TZ', ['p-metformin-500']);

  it('shows gaps rather than a block', () => {
    expect(pack.readiness).toBe('gaps');
  });

  it('reports the free sale certificate as expired', () => {
    expect(outcomeOf(pack, 'FREE_SALE_CERT')).toBe('expired');
  });

  it('keeps the expired certificate out of the despatch list', () => {
    expect(pack.packDocuments.some((d) => d.type === 'FREE_SALE_CERT')).toBe(false);
  });
});

describe('scenario 8 — Vietnam, Ceftriaxone: a recommended artwork gap', () => {
  const pack = packFor('VN', ['p-ceftriaxone-1g']);

  it('shows gaps', () => {
    expect(pack.readiness).toBe('gaps');
  });

  it('passes the 270-day DAV CoPP window', () => {
    expect(outcomeOf(pack, 'COPP')).toBe('satisfied');
  });

  it('reports the Vietnamese labelling mock-up as not held', () => {
    expect(outcomeOf(pack, 'ARTWORK')).toBe('missing');
  });
});

describe('scenario 9 — Vietnam, Montelukast: superseded CoA and a short CoPP', () => {
  const pack = packFor('VN', ['p-montelukast-10']);

  it('is blocked', () => {
    expect(pack.readiness).toBe('blocked');
  });

  it('uses CoA version 2.0 even though version 1.0 runs longer', () => {
    const coa = pack.results.find((r) => r.requirement.documentType === 'COA');
    expect(coa?.document?.version).toBe('2.0');
    expect(coa?.superseded.map((d) => d.version)).toEqual(['1.0']);
    expect(coa?.outcome).toBe('insufficient_validity');
  });

  it('also blocks on the CoPP being short of the DAV window', () => {
    expect(outcomeOf(pack, 'COPP')).toBe('insufficient_validity');
  });
});

describe('scenario 10 — Uzbekistan, Azithromycin: an expired CoPP', () => {
  const pack = packFor('UZ', ['p-azithromycin-500']);

  it('is blocked', () => {
    expect(pack.readiness).toBe('blocked');
  });

  it('reports the CoPP as expired', () => {
    expect(outcomeOf(pack, 'COPP')).toBe('expired');
  });

  it('separately reports the CoA as short of the 90-day window', () => {
    expect(outcomeOf(pack, 'COA')).toBe('insufficient_validity');
  });
});

describe('scenario 11 — Kazakhstan, Paracetamol against Kazakhstan, Ceftriaxone', () => {
  const clean = packFor('KZ', ['p-paracetamol-500']);
  const blocked = packFor('KZ', ['p-ceftriaxone-1g']);

  it('passes for Paracetamol under the twelve-month NCELS windows', () => {
    expect(clean.readiness).toBe('ready');
  });

  it('blocks for Ceftriaxone on the free sale certificate', () => {
    expect(blocked.readiness).toBe('blocked');
    expect(outcomeOf(blocked, 'FREE_SALE_CERT')).toBe('insufficient_validity');
  });
});

describe('scenario 12 — the same certificate passes Kenya and fails Kazakhstan', () => {
  const kenya = packFor('KE', ['p-ceftriaxone-1g']);
  const kazakhstan = packFor('KZ', ['p-ceftriaxone-1g']);

  it('accepts the free sale certificate for Kenya', () => {
    expect(outcomeOf(kenya, 'FREE_SALE_CERT')).toBe('satisfied');
  });

  it('rejects the very same certificate for Kazakhstan', () => {
    expect(outcomeOf(kazakhstan, 'FREE_SALE_CERT')).toBe('insufficient_validity');
  });

  it('is testing one document, not two', () => {
    const a = kenya.results.find((r) => r.requirement.documentType === 'FREE_SALE_CERT')?.document;
    const b = kazakhstan.results.find(
      (r) => r.requirement.documentType === 'FREE_SALE_CERT',
    )?.document;
    expect(a?.id).toBe(b?.id);
  });

  it('records a 75-day shortfall against the Kazakh window', () => {
    expect(
      kazakhstan.results.find((r) => r.requirement.documentType === 'FREE_SALE_CERT')
        ?.validityShortfallDays,
    ).toBe(75);
  });
});

describe('scenario 13 — Sri Lanka, Ofloxacin + Ornidazole: an expired CoA', () => {
  const pack = packFor('LK', ['p-ofloxacin-ornidazole']);

  it('is blocked', () => {
    expect(pack.readiness).toBe('blocked');
  });

  it('names the CoA as the single blocker', () => {
    expect(pack.blockers.map((b) => b.requirement.documentType)).toEqual(['COA']);
  });

  it('picks the later of the two expired CoA versions', () => {
    expect(pack.expired[0]?.document?.version).toBe('2.0');
  });
});

describe('scenario 14 — Sri Lanka, Domperidone and Paracetamol: expiry warning only', () => {
  const pack = packFor('LK', ['p-domperidone-susp', 'p-paracetamol-500']);

  it('needs attention rather than being blocked', () => {
    expect(pack.readiness).toBe('attention');
  });

  it('flags exactly one document as expiring soon', () => {
    expect(pack.expiringSoon).toHaveLength(1);
    expect(pack.expiringSoon[0]?.requirement.documentType).toBe('COA');
    expect(pack.expiringSoon[0]?.productId).toBe('p-domperidone-susp');
  });

  it('still sends the expiring document', () => {
    expect(pack.packDocuments.some((d) => d.id === pack.expiringSoon[0]?.document?.id)).toBe(true);
  });
});

describe('scenario 15 — Myanmar, Metformin: no CoPP has ever been raised', () => {
  const pack = packFor('MM', ['p-metformin-500']);

  it('is blocked', () => {
    expect(pack.readiness).toBe('blocked');
  });

  it('reports the CoPP as not held rather than as expired', () => {
    expect(outcomeOf(pack, 'COPP')).toBe('missing');
  });

  it('separately reports the expired free sale certificate as a recommended gap', () => {
    const fsc = pack.results.find((r) => r.requirement.documentType === 'FREE_SALE_CERT');
    expect(fsc?.outcome).toBe('expired');
    expect(fsc?.requirement.mandatory).toBe(false);
  });
});

describe('scenario 16 — Philippines, Paracetamol and Cefixime together', () => {
  const pack = packFor('PH', ['p-paracetamol-500', 'p-cefixime-200']);

  it('is ready', () => {
    expect(pack.readiness).toBe('ready');
  });

  it('expands the six FDA PH rules across two products plus one site rule', () => {
    expect(pack.totalRequirements).toBe(11);
  });

  it('sends the site GMP certificate only once', () => {
    expect(pack.packDocuments.filter((d) => d.type === 'GMP_CERTIFICATE')).toHaveLength(1);
  });
});

describe('scenario 17 — Peru and Guatemala, Paracetamol: two Latin American windows', () => {
  it('passes the twelve-month DIGEMID windows', () => {
    expect(packFor('PE', ['p-paracetamol-500']).readiness).toBe('ready');
  });

  it('passes the shorter Guatemalan windows', () => {
    expect(packFor('GT', ['p-paracetamol-500']).readiness).toBe('ready');
  });
});

describe('scenario 18 — Guatemala, Amoxicillin: short CoA against a six-month market', () => {
  const pack = packFor('GT', ['p-amoxicillin-500']);

  it('is blocked on the CoA', () => {
    expect(pack.readiness).toBe('blocked');
    expect(outcomeOf(pack, 'COA')).toBe('insufficient_validity');
  });

  it('accepts the free sale certificate that Nigeria rejects', () => {
    expect(outcomeOf(pack, 'FREE_SALE_CERT')).toBe('satisfied');
    expect(outcomeOf(packFor('NG', ['p-amoxicillin-500']), 'FREE_SALE_CERT')).toBe(
      'insufficient_validity',
    );
  });
});

describe('scenario 19 — Kenya, Ibuprofen suspension: CoPP short of the PPB window', () => {
  const pack = packFor('KE', ['p-ibuprofen-susp']);

  it('is blocked', () => {
    expect(pack.readiness).toBe('blocked');
  });

  it('reports the CoPP shortfall', () => {
    expect(outcomeOf(pack, 'COPP')).toBe('insufficient_validity');
  });
});

describe('scenario 20 — Myanmar, Cefixime: a product with no safety data sheet', () => {
  const pack = packFor('MM', ['p-cefixime-200']);

  it('is ready, because Myanmar does not ask for a safety data sheet', () => {
    expect(pack.readiness).toBe('ready');
  });

  it('does not silently invent one', () => {
    expect(pack.results.some((r) => r.requirement.documentType === 'MSDS')).toBe(false);
  });
});

describe('scenario 21 — Nigeria, Cefixime: the same missing safety data sheet is a gap there', () => {
  const pack = packFor('NG', ['p-cefixime-200']);

  it('reports the safety data sheet as a recommended gap', () => {
    const msds = pack.results.find((r) => r.requirement.documentType === 'MSDS');
    expect(msds?.outcome).toBe('missing');
    expect(msds?.requirement.mandatory).toBe(false);
  });

  it('is blocked on the missing CoPP for Nigeria, not on the safety data sheet', () => {
    expect(pack.blockers.map((b) => b.requirement.documentType)).toContain('COPP');
    expect(pack.blockers.map((b) => b.requirement.documentType)).not.toContain('MSDS');
  });
});

describe('the seeded desk as a whole', () => {
  const packs = ENQUIRIES.map((enquiry) =>
    computePack({
      enquiry,
      market: enquiry.market ? (MARKET_BY_CODE.get(enquiry.market) ?? null) : null,
      products: enquiry.productIds
        .map((id) => PRODUCT_BY_ID.get(id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
      library: DOCUMENTS,
      asOf: SEED_TODAY,
    }),
  );

  it('holds enough enquiries to look like a working desk', () => {
    expect(ENQUIRIES.length).toBeGreaterThanOrEqual(15);
  });

  it('covers every pipeline stage', () => {
    expect(new Set(packs.map((p) => p.stage))).toEqual(
      new Set(['unclassified', 'awaiting_review', 'gaps_flagged', 'released', 'sent']),
    );
  });

  it('covers every readiness verdict on classified enquiries', () => {
    const classified = packs.filter((p) => p.stage !== 'unclassified');
    expect(new Set(classified.map((p) => p.readiness))).toEqual(
      new Set(['ready', 'attention', 'gaps', 'blocked']),
    );
  });

  it('never marks an enquiry sent without a recorded release', () => {
    for (const enquiry of ENQUIRIES) {
      if (enquiry.sentAt) expect(enquiry.review).not.toBeNull();
    }
  });

  it('never puts an expired document into any despatch list', () => {
    for (const pack of packs) {
      for (const document of pack.packDocuments) {
        if (!document.expiryDate) continue;
        expect(document.expiryDate >= SEED_TODAY).toBe(true);
      }
    }
  });

  it('references only products and markets that exist', () => {
    for (const enquiry of ENQUIRIES) {
      if (enquiry.market) expect(MARKET_BY_CODE.has(enquiry.market)).toBe(true);
      for (const id of enquiry.productIds) expect(PRODUCT_BY_ID.has(id)).toBe(true);
    }
  });
});
