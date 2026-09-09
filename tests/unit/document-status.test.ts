import { describe, expect, it } from 'vitest';
import {
  compareVersions,
  candidateDocuments,
  currentDocumentIds,
  daysToExpiry,
  documentStatus,
  sortNewestFirst,
  EXPIRY_WINDOW_30,
  EXPIRY_WINDOW_60,
} from '@/lib/engine/pack';
import { doc, on, TODAY } from './fixtures';

describe('daysToExpiry', () => {
  it('counts remaining validity', () => {
    expect(daysToExpiry(doc({ type: 'COPP', expiryDate: on(120) }), TODAY)).toBe(120);
  });

  it('goes negative once the document has lapsed', () => {
    expect(daysToExpiry(doc({ type: 'COPP', expiryDate: on(-9) }), TODAY)).toBe(-9);
  });

  it('returns null for a document with no expiry date', () => {
    expect(daysToExpiry(doc({ type: 'SPEC_SHEET', expiryDate: null }), TODAY)).toBeNull();
  });
});

describe('documentStatus thresholds', () => {
  it('is valid well beyond the 60-day window', () => {
    expect(documentStatus(doc({ type: 'COPP', expiryDate: on(400) }), TODAY)).toBe('valid');
  });

  it('is valid on the day after the 60-day window closes', () => {
    expect(documentStatus(doc({ type: 'COPP', expiryDate: on(EXPIRY_WINDOW_60 + 1) }), TODAY)).toBe(
      'valid',
    );
  });

  it('enters the 60-day window exactly on day 60', () => {
    expect(documentStatus(doc({ type: 'COPP', expiryDate: on(EXPIRY_WINDOW_60) }), TODAY)).toBe(
      'expiring_60',
    );
  });

  it('stays in the 60-day window on day 31', () => {
    expect(documentStatus(doc({ type: 'COPP', expiryDate: on(EXPIRY_WINDOW_30 + 1) }), TODAY)).toBe(
      'expiring_60',
    );
  });

  it('enters the 30-day window exactly on day 30', () => {
    expect(documentStatus(doc({ type: 'COPP', expiryDate: on(EXPIRY_WINDOW_30) }), TODAY)).toBe(
      'expiring_30',
    );
  });

  it('is still in the 30-day window with one day to run', () => {
    expect(documentStatus(doc({ type: 'COPP', expiryDate: on(1) }), TODAY)).toBe('expiring_30');
  });

  it('treats the printed expiry day itself as still valid', () => {
    expect(documentStatus(doc({ type: 'COPP', expiryDate: on(0) }), TODAY)).toBe('expiring_30');
  });

  it('lapses the day after the printed expiry date', () => {
    expect(documentStatus(doc({ type: 'COPP', expiryDate: on(-1) }), TODAY)).toBe('expired');
  });

  it('reports a long-lapsed certificate as expired', () => {
    expect(documentStatus(doc({ type: 'GMP_CERTIFICATE', expiryDate: on(-880) }), TODAY)).toBe(
      'expired',
    );
  });

  it('treats a document with no expiry date as valid', () => {
    expect(documentStatus(doc({ type: 'SPEC_SHEET', expiryDate: null }), TODAY)).toBe('valid');
  });
});

describe('compareVersions', () => {
  it('orders single-segment versions numerically', () => {
    expect(compareVersions('2', '3')).toBeLessThan(0);
  });

  it('orders dotted versions numerically, not lexically', () => {
    expect(compareVersions('2.9', '2.10')).toBeLessThan(0);
  });

  it('treats a missing segment as zero', () => {
    expect(compareVersions('3', '3.0')).toBe(0);
  });

  it('returns zero for identical versions', () => {
    expect(compareVersions('1.4', '1.4')).toBe(0);
  });

  it('orders a major bump above a minor one', () => {
    expect(compareVersions('2.0', '1.99')).toBeGreaterThan(0);
  });
});

describe('sortNewestFirst', () => {
  it('puts the highest version first', () => {
    const v1 = doc({ type: 'COA', version: '1.0' });
    const v3 = doc({ type: 'COA', version: '3.0' });
    const v2 = doc({ type: 'COA', version: '2.0' });
    expect(sortNewestFirst([v1, v3, v2]).map((d) => d.version)).toEqual(['3.0', '2.0', '1.0']);
  });

  it('breaks a version tie on the later issue date', () => {
    const older = doc({ type: 'COA', version: '2.0', issueDate: on(-200) });
    const newer = doc({ type: 'COA', version: '2.0', issueDate: on(-20) });
    expect(sortNewestFirst([older, newer])[0]).toBe(newer);
  });

  it('does not mutate the array it was given', () => {
    const input = [doc({ type: 'COA', version: '1.0' }), doc({ type: 'COA', version: '2.0' })];
    const before = input.map((d) => d.id);
    sortNewestFirst(input);
    expect(input.map((d) => d.id)).toEqual(before);
  });
});

describe('currentDocumentIds', () => {
  it('keeps the newest issue of each series and drops the rest', () => {
    const v1 = doc({ type: 'GMP_CERTIFICATE', version: '1.0' });
    const v2 = doc({ type: 'GMP_CERTIFICATE', version: '2.0' });
    const v3 = doc({ type: 'GMP_CERTIFICATE', version: '3.0' });
    const ids = currentDocumentIds([v1, v3, v2]);
    expect([...ids]).toEqual([v3.id]);
  });

  it('treats the same document type for different products as different series', () => {
    const a = doc({ type: 'COA', productId: 'a' });
    const b = doc({ type: 'COA', productId: 'b' });
    expect(currentDocumentIds([a, b]).size).toBe(2);
  });

  it('treats the same document type for different destinations as different series', () => {
    const ke = doc({ type: 'COPP', productId: 'a', market: 'KE' });
    const ng = doc({ type: 'COPP', productId: 'a', market: 'NG' });
    expect(currentDocumentIds([ke, ng]).size).toBe(2);
  });

  it('returns nothing for an empty library', () => {
    expect(currentDocumentIds([]).size).toBe(0);
  });
});

describe('candidateDocuments scoping', () => {
  const gmp = doc({ type: 'GMP_CERTIFICATE', productId: null, market: null });
  const coa = doc({ type: 'COA', productId: 'fx-product', market: null });
  const otherCoa = doc({ type: 'COA', productId: 'other-product', market: null });
  const coppKe = doc({ type: 'COPP', productId: 'fx-product', market: 'KE' });
  const coppNg = doc({ type: 'COPP', productId: 'fx-product', market: 'NG' });
  const library = [gmp, coa, otherCoa, coppKe, coppNg];

  it('matches a site document ignoring product and market', () => {
    expect(candidateDocuments(library, 'GMP_CERTIFICATE', 'fx-product', 'KE')).toEqual([gmp]);
  });

  it('matches a product document across every destination', () => {
    expect(candidateDocuments(library, 'COA', 'fx-product', 'NG')).toEqual([coa]);
  });

  it('does not match another product', () => {
    expect(candidateDocuments(library, 'COA', 'unknown-product', null)).toEqual([]);
  });

  it('matches a destination-specific document only for its own market', () => {
    expect(candidateDocuments(library, 'COPP', 'fx-product', 'KE')).toEqual([coppKe]);
    expect(candidateDocuments(library, 'COPP', 'fx-product', 'NG')).toEqual([coppNg]);
  });

  it('returns nothing for a destination with no certificate on file', () => {
    expect(candidateDocuments(library, 'COPP', 'fx-product', 'MM')).toEqual([]);
  });
});
