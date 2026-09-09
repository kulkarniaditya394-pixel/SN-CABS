import { describe, expect, it } from 'vitest';
import { computePack, computeReadiness, computeStage, resolveRequirement } from '@/lib/engine/pack';
import { doc, enquiry, market, on, product, requirement, TODAY } from './fixtures';

const P = 'fx-product';

function resultFor(
  type: Parameters<typeof requirement>[0],
  library: Parameters<typeof resolveRequirement>[1],
  overrides: Parameters<typeof requirement>[1] = {},
) {
  return resolveRequirement(requirement(type, overrides), library, P, 'KE', TODAY);
}

describe('computeReadiness', () => {
  const healthy = [doc({ type: 'COA', productId: P, expiryDate: on(400) })];
  const soon = [doc({ type: 'COA', productId: P, expiryDate: on(45) })];
  const lapsed = [doc({ type: 'COA', productId: P, expiryDate: on(-5) })];

  it('is ready when every requirement is satisfied', () => {
    expect(computeReadiness([resultFor('COA', healthy)])).toBe('ready');
  });

  it('is ready when there are no requirements at all', () => {
    expect(computeReadiness([])).toBe('ready');
  });

  it('needs attention when something is on file but expiring', () => {
    expect(computeReadiness([resultFor('COA', healthy), resultFor('COA', soon)])).toBe('attention');
  });

  it('is blocked when a mandatory requirement is unmet', () => {
    expect(computeReadiness([resultFor('COA', lapsed)])).toBe('blocked');
  });

  it('shows gaps when only a recommended requirement is unmet', () => {
    expect(computeReadiness([resultFor('COA', [], { mandatory: false })])).toBe('gaps');
  });

  it('lets a mandatory blocker outrank a recommended one', () => {
    expect(
      computeReadiness([
        resultFor('COA', [], { mandatory: false }),
        resultFor('COPP', [], { mandatory: true }),
      ]),
    ).toBe('blocked');
  });

  it('lets a recommended blocker outrank a soon-expiring document', () => {
    expect(
      computeReadiness([resultFor('COA', soon), resultFor('COPP', [], { mandatory: false })]),
    ).toBe('gaps');
  });

  it('treats a mandatory shortfall as blocking even though the document is valid', () => {
    expect(computeReadiness([resultFor('COA', soon, { minValidityDays: 180 })])).toBe('blocked');
  });
});

describe('computeStage', () => {
  it('is unclassified while no market has been set', () => {
    expect(computeStage(enquiry({ market: null, classifiedAt: null, productIds: [] }), 'ready')).toBe(
      'unclassified',
    );
  });

  it('is unclassified while no product has been identified', () => {
    expect(computeStage(enquiry({ productIds: [] }), 'ready')).toBe('unclassified');
  });

  it('is unclassified when the market is set but classification was never recorded', () => {
    expect(computeStage(enquiry({ classifiedAt: null }), 'ready')).toBe('unclassified');
  });

  it('awaits review once a clean pack is assembled', () => {
    expect(computeStage(enquiry(), 'ready')).toBe('awaiting_review');
  });

  it('awaits review when the only issue is an approaching expiry', () => {
    expect(computeStage(enquiry(), 'attention')).toBe('awaiting_review');
  });

  it('flags gaps when a recommended document is unmet', () => {
    expect(computeStage(enquiry(), 'gaps')).toBe('gaps_flagged');
  });

  it('flags gaps when a mandatory document blocks the pack', () => {
    expect(computeStage(enquiry(), 'blocked')).toBe('gaps_flagged');
  });

  it('is released once a reviewer has signed it off', () => {
    const signed = enquiry({
      review: { releasedBy: 'Dr Meera Vaidya', releasedAt: on(-1), note: 'Checked.' },
    });
    expect(computeStage(signed, 'ready')).toBe('released');
  });

  it('is sent once the released pack has gone out', () => {
    const sent = enquiry({
      review: { releasedBy: 'Dr Meera Vaidya', releasedAt: on(-2), note: 'Checked.' },
      sentAt: on(-1),
    });
    expect(computeStage(sent, 'ready')).toBe('sent');
  });

  it('never reports sent for an enquiry that was never classified', () => {
    const odd = enquiry({ classifiedAt: null, market: null, productIds: [], sentAt: on(-1) });
    expect(computeStage(odd, 'ready')).toBe('unclassified');
  });
});

describe('computePack assembly', () => {
  const base = {
    enquiry: enquiry({ receivedAt: on(-4), deadline: on(20) }),
    products: [product()],
    asOf: TODAY,
  };

  it('expands site rules once and product rules per product', () => {
    const pack = computePack({
      ...base,
      enquiry: enquiry({ productIds: [P, 'second'] }),
      products: [product(), product({ id: 'second', inn: 'Otheramol', code: 'FX-002' })],
      market: market([requirement('GMP_CERTIFICATE'), requirement('COA')]),
      library: [],
    });
    expect(pack.totalRequirements).toBe(3);
  });

  it('computes no requirements when the enquiry has no market', () => {
    const pack = computePack({ ...base, market: null, library: [] });
    expect(pack.results).toHaveLength(0);
    expect(pack.stage).toBe('awaiting_review');
  });

  it('puts every non-expired current document into the despatch list', () => {
    const gmp = doc({ type: 'GMP_CERTIFICATE', expiryDate: on(500) });
    const coa = doc({ type: 'COA', productId: P, expiryDate: on(200) });
    const pack = computePack({
      ...base,
      market: market([requirement('GMP_CERTIFICATE'), requirement('COA')]),
      library: [gmp, coa],
    });
    expect(pack.packDocuments.map((d) => d.id).sort()).toEqual([gmp.id, coa.id].sort());
  });

  it('keeps an expired document out of the despatch list', () => {
    const coa = doc({ type: 'COA', productId: P, expiryDate: on(-3) });
    const pack = computePack({ ...base, market: market([requirement('COA')]), library: [coa] });
    expect(pack.packDocuments).toHaveLength(0);
  });

  it('still despatches a document that is merely expiring soon', () => {
    const coa = doc({ type: 'COA', productId: P, expiryDate: on(20) });
    const pack = computePack({ ...base, market: market([requirement('COA')]), library: [coa] });
    expect(pack.packDocuments).toHaveLength(1);
    expect(pack.readiness).toBe('attention');
  });

  it('lists a site document once even when two products need it', () => {
    const gmp = doc({ type: 'GMP_CERTIFICATE', expiryDate: on(500) });
    const pack = computePack({
      ...base,
      enquiry: enquiry({ productIds: [P, 'second'] }),
      products: [product(), product({ id: 'second', inn: 'Otheramol', code: 'FX-002' })],
      market: market([requirement('GMP_CERTIFICATE')]),
      library: [gmp],
    });
    expect(pack.packDocuments).toHaveLength(1);
  });

  it('totals the pages of the despatch list', () => {
    const pack = computePack({
      ...base,
      market: market([requirement('COA'), requirement('STABILITY_SUMMARY')]),
      library: [
        doc({ type: 'COA', productId: P, expiryDate: on(300), pages: 4 }),
        doc({ type: 'STABILITY_SUMMARY', productId: P, expiryDate: on(300), pages: 18 }),
      ],
    });
    expect(pack.totalPages).toBe(22);
  });

  it('counts days since the enquiry landed and days to the buyer deadline', () => {
    const pack = computePack({ ...base, market: market([]), library: [] });
    expect(pack.daysSinceReceived).toBe(4);
    expect(pack.daysToDeadline).toBe(20);
  });

  it('leaves the deadline count null when the buyer gave no date', () => {
    const pack = computePack({
      ...base,
      enquiry: enquiry({ deadline: null }),
      market: market([]),
      library: [],
    });
    expect(pack.daysToDeadline).toBeNull();
  });

  it('records only mandatory failures as blockers', () => {
    const pack = computePack({
      ...base,
      market: market([
        requirement('COPP', { mandatory: true }),
        requirement('MSDS', { mandatory: false }),
      ]),
      library: [],
    });
    expect(pack.blockers).toHaveLength(1);
    expect(pack.blockers[0]?.requirement.documentType).toBe('COPP');
    expect(pack.missing).toHaveLength(2);
  });

  it('reports when the rule pack still needs RA confirmation', () => {
    const pack = computePack({ ...base, market: market([requirement('COA')]), library: [] });
    expect(pack.hasUnconfirmedRules).toBe(true);
  });

  it('reports a fully confirmed rule pack as confirmed', () => {
    const pack = computePack({
      ...base,
      market: market([requirement('COA', { confirmationStatus: 'confirmed by RA' })]),
      library: [],
    });
    expect(pack.hasUnconfirmedRules).toBe(false);
  });

  it('orders results by product, then by the order documents appear in a pack', () => {
    const pack = computePack({
      ...base,
      market: market([requirement('COA'), requirement('GMP_CERTIFICATE'), requirement('COPP')]),
      library: [],
    });
    expect(pack.results.map((r) => r.requirement.documentType)).toEqual([
      'GMP_CERTIFICATE',
      'COPP',
      'COA',
    ]);
  });
});
