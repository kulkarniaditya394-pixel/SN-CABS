import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Crumb, PageHeader, Stat, StatStrip } from '@/components/Chrome';
import { DOCUMENT_TYPE_LABEL, DOCUMENT_TYPE_SCOPE, DOCUMENT_TYPE_SHORT } from '@/lib/types';
import { MARKET_BY_CODE } from '@/lib/data/markets';
import { PRODUCTS, productLabel } from '@/lib/data/products';
import { asOfDate, listDocuments, listEnquiriesWithPacks } from '@/lib/data/store';
import { resolveRequirement } from '@/lib/engine/pack';
import { OUTCOME_CHIP, OUTCOME_LABEL } from '@/lib/ui';

export const dynamic = 'force-dynamic';

export default function MarketRulePackPage({ params }: { params: { code: string } }) {
  const market = MARKET_BY_CODE.get(params.code.toUpperCase());
  if (!market) notFound();

  const asOf = asOfDate();
  const library = listDocuments();
  const enquiries = listEnquiriesWithPacks(asOf).filter((r) => r.enquiry.market === market.code);

  const productRules = market.requiredDocumentSet.filter(
    (r) => DOCUMENT_TYPE_SCOPE[r.documentType] !== 'site',
  );
  const siteRules = market.requiredDocumentSet.filter(
    (r) => DOCUMENT_TYPE_SCOPE[r.documentType] === 'site',
  );

  const coverage = PRODUCTS.map((product) => {
    const results = productRules.map((rule) =>
      resolveRequirement(rule, library, product.id, market.code, asOf),
    );
    const clean = results.filter((r) => r.outcome === 'satisfied').length;
    const blocking = results.filter(
      (r) => r.requirement.mandatory && r.outcome !== 'satisfied' && r.outcome !== 'expiring_soon',
    ).length;
    return { product, results, clean, blocking };
  }).sort((a, b) => a.blocking - b.blocking || b.clean - a.clean);

  const unconfirmed = market.requiredDocumentSet.filter(
    (r) => r.confirmationStatus !== 'confirmed by RA',
  ).length;
  const readyProducts = coverage.filter((c) => c.blocking === 0).length;

  return (
    <>
      <PageHeader
        eyebrow={market.region}
        title={`${market.country} rule pack`}
        meta={
          <>
            <Crumb href="/markets">Market rule packs</Crumb>
            <span className="px-1.5 text-ink-3">/</span>
            {market.regulator} ({market.regulatorAbbrev})
          </>
        }
      />

      <StatStrip>
        <Stat label="Requirements" value={market.requiredDocumentSet.length} note="per product set" />
        <Stat
          label="Mandatory"
          value={market.requiredDocumentSet.filter((r) => r.mandatory).length}
          note="block release"
        />
        <Stat
          label="Confirmed by RA"
          value={market.requiredDocumentSet.length - unconfirmed}
          note={`${unconfirmed} awaiting first-use confirmation`}
        />
        <Stat
          label="Portfolio ready"
          value={`${readyProducts}/${PRODUCTS.length}`}
          tone={readyProducts === PRODUCTS.length ? 'var(--valid-fg)' : undefined}
          note="products with no mandatory gap"
        />
        <Stat label="Open enquiries" value={enquiries.filter((e) => e.pack.stage !== 'sent').length} />
        <Stat label="Longest window" value={`${Math.max(...market.requiredDocumentSet.map((r) => r.minValidityDays))} d`} note="remaining validity expected" />
      </StatStrip>

      <div className="grid grid-cols-1 gap-px bg-rule lg:grid-cols-[minmax(0,1fr)_330px]">
        <section className="bg-surface">
          <div className="panel-head">
            <span className="panel-title">Required document set</span>
            <span className="eyebrow">{market.regulatorAbbrev}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="grid-table">
              <thead>
                <tr>
                  <th className="min-w-[230px]">Document</th>
                  <th className="w-[112px]">Scope</th>
                  <th className="w-[104px]">Weight</th>
                  <th className="w-[110px] text-right">Min. validity</th>
                  <th className="w-[164px]">Review status</th>
                  <th className="min-w-[240px]">Why this authority asks for it</th>
                </tr>
              </thead>
              <tbody>
                {market.requiredDocumentSet.map((rule) => (
                  <tr key={rule.documentType}>
                    <td>
                      <div className="font-medium text-ink">
                        {DOCUMENT_TYPE_LABEL[rule.documentType]}
                      </div>
                      <div className="mt-0.5 font-mono text-micro uppercase text-ink-3">
                        {DOCUMENT_TYPE_SHORT[rule.documentType]}
                      </div>
                    </td>
                    <td className="text-tiny">
                      {
                        {
                          site: 'Site',
                          product: 'Per product',
                          product_market: 'Per product, per destination',
                        }[DOCUMENT_TYPE_SCOPE[rule.documentType]]
                      }
                    </td>
                    <td>
                      <span className={rule.mandatory ? 'chip chip-neutral' : 'chip chip-plain'}>
                        {rule.mandatory ? 'Mandatory' : 'Recommended'}
                      </span>
                    </td>
                    <td className="num text-right">
                      {rule.minValidityDays === 0 ? (
                        <span className="text-ink-3">unexpired</span>
                      ) : (
                        `${rule.minValidityDays} d`
                      )}
                    </td>
                    <td>
                      {rule.confirmationStatus === 'confirmed by RA' ? (
                        <span className="chip chip-valid">Confirmed by RA</span>
                      ) : (
                        <span className="chip chip-neutral" title={rule.confirmationStatus}>
                          Typical · RA to confirm
                        </span>
                      )}
                    </td>
                    <td className="text-tiny text-ink-2">{rule.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="panel-head border-t border-rule">
            <span className="panel-title">Portfolio coverage against this set</span>
            <span className="eyebrow">Computed {market.code}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="grid-table">
              <thead>
                <tr>
                  <th className="min-w-[220px]">Product</th>
                  {productRules.map((rule) => (
                    <th key={rule.documentType} className="w-[104px]">
                      {DOCUMENT_TYPE_SHORT[rule.documentType]}
                    </th>
                  ))}
                  <th className="w-[92px] text-right">Clean</th>
                </tr>
              </thead>
              <tbody>
                {coverage.map(({ product, results, clean }) => (
                  <tr key={product.id}>
                    <td>
                      <div className="font-medium text-ink">{productLabel(product)}</div>
                      <div className="num mt-0.5 text-tiny text-ink-3">{product.code}</div>
                    </td>
                    {results.map((result) => (
                      <td key={result.key}>
                        <span className={OUTCOME_CHIP[result.outcome]} title={result.reason}>
                          {OUTCOME_LABEL[result.outcome]}
                        </span>
                      </td>
                    ))}
                    <td className="num text-right">
                      {clean}/{results.length}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="bg-surface">
          <div className="panel-head">
            <span className="panel-title">Regulatory affairs holds the pen</span>
          </div>
          <div className="space-y-2.5 px-4 py-3 text-tiny leading-relaxed text-ink-2">
            <p>
              {unconfirmed === 0
                ? `Every line in the ${market.country} set has been confirmed by regulatory affairs.`
                : `${unconfirmed} of ${market.requiredDocumentSet.length} lines in this set are recorded as typical for ${market.regulatorAbbrev} and are marked for confirmation before first use.`}
            </p>
            <p>
              A rule pack tells the desk what to gather, not what is legally sufficient. That
              judgment sits with your regulatory team, which is why every pack computed from this
              set still stops at a named reviewer before anything is sent.
            </p>
          </div>

          <div className="panel-head border-t border-rule">
            <span className="panel-title">Site requirements</span>
          </div>
          <ul className="px-4 py-3 text-tiny text-ink-2">
            {siteRules.map((rule) => {
              const result = resolveRequirement(rule, library, null, market.code, asOf);
              return (
                <li key={rule.documentType} className="mb-2 last:mb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ink">{DOCUMENT_TYPE_LABEL[rule.documentType]}</span>
                    <span className={OUTCOME_CHIP[result.outcome]}>
                      {OUTCOME_LABEL[result.outcome]}
                    </span>
                  </div>
                  <div className="mt-0.5 text-ink-3">{result.reason}</div>
                </li>
              );
            })}
          </ul>

          <div className="panel-head border-t border-rule">
            <span className="panel-title">Channel and legalisation</span>
          </div>
          <div className="space-y-2.5 px-4 py-3 text-tiny leading-relaxed text-ink-2">
            <p>{market.channelNote}</p>
            <p>{market.legalisationNote}</p>
          </div>

          <div className="panel-head border-t border-rule">
            <span className="panel-title">Enquiries from {market.country}</span>
          </div>
          <ul>
            {enquiries.length === 0 && (
              <li className="px-4 py-3 text-tiny text-ink-3">No enquiries on the desk.</li>
            )}
            {enquiries.map(({ enquiry, pack }) => (
              <li key={enquiry.id} className="border-b border-rule px-4 py-2.5 last:border-b-0">
                <div className="flex items-baseline justify-between gap-2">
                  <Link
                    href={`/enquiries/${enquiry.id}`}
                    className="num text-tiny font-medium text-brand hover:underline"
                  >
                    {enquiry.reference}
                  </Link>
                  <span className="text-tiny text-ink-3">{pack.daysSinceReceived} d</span>
                </div>
                <div className="mt-0.5 text-tiny text-ink-2">{enquiry.buyerCompany}</div>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
