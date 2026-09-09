import { describe, expect, it } from 'vitest';
import { computePack } from '@/lib/engine/pack';
import { packBrief, renderTemplateDraft, renderTemplateSummary } from '@/lib/engine/draft';
import { SEED_TODAY } from '@/lib/data/clock';
import { DOCUMENTS } from '@/lib/data/documents';
import { MARKET_BY_CODE } from '@/lib/data/markets';
import { PRODUCT_BY_ID } from '@/lib/data/products';
import { enquiry as fixtureEnquiry } from './fixtures';

function build(marketCode: string | null, productIds: string[]) {
  const enquiry = fixtureEnquiry({
    market: marketCode,
    productIds,
    classifiedAt: marketCode ? SEED_TODAY : null,
    buyerName: 'Josphat Kimani',
    buyerCompany: 'Rift Valley Pharmaceuticals Ltd',
    receivedAt: SEED_TODAY,
    subject: 'Documentation request',
  });
  const pack = computePack({
    enquiry,
    market: marketCode ? (MARKET_BY_CODE.get(marketCode) ?? null) : null,
    products: productIds
      .map((id) => PRODUCT_BY_ID.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    library: DOCUMENTS,
    asOf: SEED_TODAY,
  });
  return { enquiry, pack };
}

describe('renderTemplateDraft — a clean pack', () => {
  const { enquiry, pack } = build('KE', ['p-paracetamol-500']);
  const draft = renderTemplateDraft(enquiry, pack);

  it('addresses the buyer by name', () => {
    expect(draft).toContain('Dear Josphat Kimani,');
  });

  it('lists every document being sent', () => {
    for (const document of pack.packDocuments) {
      expect(draft).toContain(document.title);
    }
  });

  it('states the page count of the pack', () => {
    expect(draft).toContain(`${pack.totalPages} pages`);
  });

  it('does not raise a gap that does not exist', () => {
    expect(draft).not.toContain('not available in a sendable form');
  });

  it('signs off with the export desk and the site address', () => {
    expect(draft).toContain('Export Desk');
    expect(draft).toContain('GIDC Ankleshwar');
  });
});

describe('renderTemplateDraft — an honest reply when documents are missing', () => {
  const { enquiry, pack } = build('MM', ['p-metformin-500']);
  const draft = renderTemplateDraft(enquiry, pack);

  it('says plainly that an item is not available', () => {
    expect(draft).toContain('not available in a sendable form today');
  });

  it('names the certificate that is not held', () => {
    expect(draft).toContain(
      'Certificate of Pharmaceutical Product — Metformin hydrochloride Tablet 500 mg: not currently held',
    );
  });

  it('does not promise a document it cannot send', () => {
    expect(draft).not.toContain('attached herewith the complete set');
  });

  it('never invents a delivery date', () => {
    expect(draft).toContain('confirm the expected date for each item separately');
  });
});

describe('renderTemplateDraft — expiry and shortfall wording', () => {
  it('warns about a document that is included but close to renewal', () => {
    const { enquiry, pack } = build('LK', ['p-domperidone-susp']);
    const draft = renderTemplateDraft(enquiry, pack);
    expect(draft).toContain('approaching renewal');
  });

  it('explains a shortfall as a validity window, not as an expiry', () => {
    const { enquiry, pack } = build('KZ', ['p-ceftriaxone-1g']);
    const draft = renderTemplateDraft(enquiry, pack);
    expect(draft).toContain('short of the remaining validity this authority expects');
  });

  it('encloses a short-window document rather than calling it unsendable', () => {
    const { enquiry, pack } = build('KZ', ['p-ceftriaxone-1g']);
    const draft = renderTemplateDraft(enquiry, pack);
    const fsc = pack.packDocuments.find((d) => d.type === 'FREE_SALE_CERT');
    expect(fsc).toBeDefined();
    expect(draft).toContain(`- ${fsc!.title}`);
    expect(draft).toContain('carries less remaining validity than NCELS normally expects');
    expect(draft).not.toContain('not available in a sendable form today');
  });

  it('separates recommended items from mandatory ones', () => {
    const { enquiry, pack } = build('KE', ['p-cefixime-200']);
    const draft = renderTemplateDraft(enquiry, pack);
    expect(draft).toContain('not part of the core set');
    expect(draft).not.toContain('not available in a sendable form today');
  });

  it('carries the legalisation note for the destination', () => {
    const { enquiry, pack } = build('VN', ['p-paracetamol-500']);
    expect(renderTemplateDraft(enquiry, pack)).toContain('consularised at the Vietnamese Embassy');
  });
});

describe('renderTemplateDraft — an unclassified enquiry', () => {
  const { enquiry, pack } = build(null, []);
  const draft = renderTemplateDraft(enquiry, pack);

  it('does not claim to have assembled anything', () => {
    expect(draft).toContain('confirming the destination market');
  });

  it('encloses nothing', () => {
    expect(draft).not.toContain('Enclosed (');
  });
});

describe('packBrief', () => {
  const { enquiry, pack } = build('NG', ['p-azithromycin-500']);
  const brief = packBrief(enquiry, pack);

  it('states the computed readiness', () => {
    expect(brief).toContain('Computed readiness: blocked');
  });

  it('lists the gaps that the reply must state honestly', () => {
    expect(brief).toContain('Gaps that must be stated honestly in the reply:');
    expect(brief).toContain('Artwork / Labelling Approval');
  });

  it('marks which gaps are mandatory', () => {
    expect(brief).toContain('[mandatory: yes]');
  });

  it('names the regulator so the reply can reference it', () => {
    expect(brief).toContain('NAFDAC');
  });

  it('reports "none" rather than omitting the section when there are no gaps', () => {
    const clean = build('KE', ['p-paracetamol-500']);
    expect(packBrief(clean.enquiry, clean.pack)).toContain('- none; the set is complete');
  });
});

describe('renderTemplateSummary', () => {
  it('summarises a clean pack without inventing problems', () => {
    const { enquiry, pack } = build('KE', ['p-paracetamol-500']);
    const summary = renderTemplateSummary(enquiry, pack);
    expect(summary).toContain('are on file and current');
    expect(summary).toContain('waiting on regulatory affairs');
  });

  it('counts the blockers on a blocked pack', () => {
    const { enquiry, pack } = build('UZ', ['p-azithromycin-500']);
    const summary = renderTemplateSummary(enquiry, pack);
    expect(summary).toContain('cannot be released');
    expect(summary).toContain('1 expired');
  });

  it('says nothing has been computed for an unclassified enquiry', () => {
    const { enquiry, pack } = build(null, []);
    expect(renderTemplateSummary(enquiry, pack)).toContain('no document set has been computed');
  });
});
