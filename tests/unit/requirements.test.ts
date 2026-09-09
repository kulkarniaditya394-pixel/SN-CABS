import { describe, expect, it } from 'vitest';
import { isBlockingOutcome, resolveRequirement } from '@/lib/engine/pack';
import { doc, on, requirement, TODAY } from './fixtures';

const P = 'fx-product';

describe('resolveRequirement — nothing on file', () => {
  it('reports a missing document when the library is empty', () => {
    const result = resolveRequirement(requirement('COPP'), [], P, 'KE', TODAY);
    expect(result.outcome).toBe('missing');
    expect(result.document).toBeNull();
  });

  it('reports missing when the only certificate names a different market', () => {
    const library = [doc({ type: 'COPP', productId: P, market: 'NG', expiryDate: on(500) })];
    expect(resolveRequirement(requirement('COPP'), library, P, 'KE', TODAY).outcome).toBe('missing');
  });

  it('reports missing when the only certificate belongs to a different product', () => {
    const library = [doc({ type: 'COA', productId: 'other', expiryDate: on(500) })];
    expect(resolveRequirement(requirement('COA'), library, P, 'KE', TODAY).outcome).toBe('missing');
  });

  it('carries the full validity window as the shortfall when nothing is held', () => {
    const result = resolveRequirement(
      requirement('COPP', { minValidityDays: 365 }),
      [],
      P,
      'KE',
      TODAY,
    );
    expect(result.validityShortfallDays).toBe(365);
  });

  it('states the gap in plain language', () => {
    const result = resolveRequirement(requirement('COPP'), [], P, 'KE', TODAY);
    expect(result.reason).toContain('No Certificate of Pharmaceutical Product on file');
  });
});

describe('resolveRequirement — health of the document on file', () => {
  it('is satisfied when the document runs well past the window', () => {
    const library = [doc({ type: 'COPP', productId: P, market: 'KE', expiryDate: on(400) })];
    const result = resolveRequirement(
      requirement('COPP', { minValidityDays: 180 }),
      library,
      P,
      'KE',
      TODAY,
    );
    expect(result.outcome).toBe('satisfied');
    expect(result.daysToExpiry).toBe(400);
    expect(result.validityShortfallDays).toBe(0);
  });

  it('flags a document that is valid but inside the 60-day window', () => {
    const library = [doc({ type: 'COPP', productId: P, market: 'KE', expiryDate: on(45) })];
    const result = resolveRequirement(requirement('COPP'), library, P, 'KE', TODAY);
    expect(result.outcome).toBe('expiring_soon');
    expect(result.documentStatus).toBe('expiring_60');
  });

  it('flags a document inside the 30-day window', () => {
    const library = [doc({ type: 'COA', productId: P, expiryDate: on(22) })];
    const result = resolveRequirement(requirement('COA'), library, P, 'KE', TODAY);
    expect(result.outcome).toBe('expiring_soon');
    expect(result.documentStatus).toBe('expiring_30');
  });

  it('reports an expired document as expired, not as expiring', () => {
    const library = [doc({ type: 'COA', productId: P, expiryDate: on(-41) })];
    const result = resolveRequirement(requirement('COA'), library, P, 'KE', TODAY);
    expect(result.outcome).toBe('expired');
    expect(result.reason).toContain('expired 41 days ago');
  });

  it('treats a version-controlled document with no expiry as satisfied', () => {
    const library = [doc({ type: 'SPEC_SHEET', productId: P, expiryDate: null, version: '5.2' })];
    const result = resolveRequirement(
      requirement('SPEC_SHEET', { minValidityDays: 365 }),
      library,
      P,
      'KE',
      TODAY,
    );
    expect(result.outcome).toBe('satisfied');
    expect(result.validityShortfallDays).toBe(0);
    expect(result.reason).toContain('controlled by version');
  });
});

describe('resolveRequirement — market validity windows', () => {
  const library = [doc({ type: 'FREE_SALE_CERT', productId: P, expiryDate: on(105) })];

  it('passes a market that only needs the document to be unexpired', () => {
    expect(
      resolveRequirement(
        requirement('FREE_SALE_CERT', { minValidityDays: 0 }),
        library,
        P,
        'MM',
        TODAY,
      ).outcome,
    ).toBe('satisfied');
  });

  it('passes a market whose window the document clears', () => {
    expect(
      resolveRequirement(
        requirement('FREE_SALE_CERT', { minValidityDays: 90 }),
        library,
        P,
        'KE',
        TODAY,
      ).outcome,
    ).toBe('satisfied');
  });

  it('fails the same document against a longer window', () => {
    const result = resolveRequirement(
      requirement('FREE_SALE_CERT', { minValidityDays: 180 }),
      library,
      P,
      'KZ',
      TODAY,
    );
    expect(result.outcome).toBe('insufficient_validity');
    expect(result.validityShortfallDays).toBe(75);
  });

  it('passes on the exact boundary of the window', () => {
    expect(
      resolveRequirement(
        requirement('FREE_SALE_CERT', { minValidityDays: 105 }),
        library,
        P,
        'KE',
        TODAY,
      ).outcome,
    ).toBe('satisfied');
  });

  it('fails one day inside the boundary', () => {
    expect(
      resolveRequirement(
        requirement('FREE_SALE_CERT', { minValidityDays: 106 }),
        library,
        P,
        'KE',
        TODAY,
      ).validityShortfallDays,
    ).toBe(1);
  });

  it('reports the shortfall in plain language', () => {
    const result = resolveRequirement(
      requirement('FREE_SALE_CERT', { minValidityDays: 180 }),
      library,
      P,
      'KZ',
      TODAY,
    );
    expect(result.reason).toContain('105 days left');
    expect(result.reason).toContain('at least 180 days');
  });

  it('prefers the expired verdict over the shortfall verdict', () => {
    const lapsed = [doc({ type: 'FREE_SALE_CERT', productId: P, expiryDate: on(-15) })];
    const result = resolveRequirement(
      requirement('FREE_SALE_CERT', { minValidityDays: 180 }),
      lapsed,
      P,
      'KZ',
      TODAY,
    );
    expect(result.outcome).toBe('expired');
  });

  it('counts a shortfall against an expired document from zero, not from a negative', () => {
    const lapsed = [doc({ type: 'FREE_SALE_CERT', productId: P, expiryDate: on(-15) })];
    const result = resolveRequirement(
      requirement('FREE_SALE_CERT', { minValidityDays: 180 }),
      lapsed,
      P,
      'KZ',
      TODAY,
    );
    expect(result.validityShortfallDays).toBe(180);
  });
});

describe('resolveRequirement — superseded versions', () => {
  it('uses the latest version and lists the rest as superseded', () => {
    const v1 = doc({ type: 'COA', productId: P, version: '1.0', expiryDate: on(700) });
    const v2 = doc({ type: 'COA', productId: P, version: '2.0', expiryDate: on(25) });
    const result = resolveRequirement(requirement('COA'), [v1, v2], P, 'KE', TODAY);
    expect(result.document?.version).toBe('2.0');
    expect(result.superseded.map((d) => d.version)).toEqual(['1.0']);
  });

  it('does not rescue a requirement with a superseded version that runs longer', () => {
    const v1 = doc({ type: 'COA', productId: P, version: '1.0', expiryDate: on(700) });
    const v2 = doc({ type: 'COA', productId: P, version: '2.0', expiryDate: on(25) });
    const result = resolveRequirement(
      requirement('COA', { minValidityDays: 90 }),
      [v1, v2],
      P,
      'KE',
      TODAY,
    );
    expect(result.outcome).toBe('insufficient_validity');
  });

  it('reports expired when the latest version has lapsed but an older one has not', () => {
    const v1 = doc({ type: 'COA', productId: P, version: '1.0', expiryDate: on(300) });
    const v2 = doc({ type: 'COA', productId: P, version: '2.0', expiryDate: on(-41) });
    expect(resolveRequirement(requirement('COA'), [v1, v2], P, 'KE', TODAY).outcome).toBe('expired');
  });

  it('ignores superseded site certificates when a current one exists', () => {
    const old1 = doc({ type: 'GMP_CERTIFICATE', version: '1.0', expiryDate: on(-880) });
    const old2 = doc({ type: 'GMP_CERTIFICATE', version: '2.0', expiryDate: on(-42) });
    const current = doc({ type: 'GMP_CERTIFICATE', version: '3.0', expiryDate: on(534) });
    const result = resolveRequirement(
      requirement('GMP_CERTIFICATE', { minValidityDays: 365 }),
      [old1, current, old2],
      null,
      'KE',
      TODAY,
    );
    expect(result.outcome).toBe('satisfied');
    expect(result.document?.version).toBe('3.0');
    expect(result.superseded).toHaveLength(2);
  });

  it('files a site requirement without a product reference', () => {
    const current = doc({ type: 'GMP_CERTIFICATE', version: '3.0', expiryDate: on(534) });
    const result = resolveRequirement(requirement('GMP_CERTIFICATE'), [current], P, 'KE', TODAY);
    expect(result.productId).toBeNull();
    expect(result.scope).toBe('site');
  });
});

describe('isBlockingOutcome', () => {
  it('treats an absent, lapsed or short document as blocking', () => {
    expect(isBlockingOutcome('missing')).toBe(true);
    expect(isBlockingOutcome('expired')).toBe(true);
    expect(isBlockingOutcome('insufficient_validity')).toBe(true);
  });

  it('does not treat a healthy or soon-expiring document as blocking', () => {
    expect(isBlockingOutcome('satisfied')).toBe(false);
    expect(isBlockingOutcome('expiring_soon')).toBe(false);
  });
});
