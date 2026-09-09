import Link from 'next/link';
import { PageHeader } from '@/components/Chrome';
import { MARKETS } from '@/lib/data/markets';
import { DOCUMENT_TYPE_SHORT } from '@/lib/types';
import { asOfDate, listEnquiriesWithPacks } from '@/lib/data/store';

export const dynamic = 'force-dynamic';

export default function MarketsPage() {
  const rows = listEnquiriesWithPacks(asOfDate());

  return (
    <>
      <PageHeader
        eyebrow="Controlled records"
        title="Market rule packs"
        meta={
          <span className="block max-w-prose">
            The document set each authority has asked for in previous correspondence, with the
            remaining validity they expect to see at despatch. Rule packs are reference data.
            Regulatory affairs signs off on a set before it is used for a market for the first time,
            and every line carries its own confirmation status.
          </span>
        }
      />

      <div className="overflow-x-auto bg-surface">
        <table className="grid-table">
          <thead>
            <tr>
              <th className="min-w-[170px]">Market</th>
              <th className="w-[150px]">Region</th>
              <th className="min-w-[230px]">Regulator</th>
              <th className="w-[74px] text-right">Rules</th>
              <th className="w-[92px] text-right">Mandatory</th>
              <th className="min-w-[240px]">Set</th>
              <th className="w-[128px]">RA status</th>
              <th className="w-[80px] text-right">Open</th>
            </tr>
          </thead>
          <tbody>
            {MARKETS.map((market) => {
              const mandatory = market.requiredDocumentSet.filter((r) => r.mandatory).length;
              const unconfirmed = market.requiredDocumentSet.filter(
                (r) => r.confirmationStatus !== 'confirmed by RA',
              ).length;
              const open = rows.filter(
                (r) => r.enquiry.market === market.code && r.pack.stage !== 'sent',
              ).length;
              return (
                <tr key={market.code}>
                  <td>
                    <Link
                      href={`/markets/${market.code}`}
                      className="font-medium text-brand hover:underline"
                    >
                      {market.country}
                    </Link>
                    <div className="num mt-0.5 text-tiny text-ink-3">{market.code}</div>
                  </td>
                  <td className="text-tiny">{market.region}</td>
                  <td>
                    <div className="text-tiny">{market.regulator}</div>
                    <div className="mt-0.5 font-mono text-micro uppercase text-ink-3">
                      {market.regulatorAbbrev}
                    </div>
                  </td>
                  <td className="num text-right">{market.requiredDocumentSet.length}</td>
                  <td className="num text-right">{mandatory}</td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {market.requiredDocumentSet.map((r) => (
                        <span
                          key={r.documentType}
                          className={r.mandatory ? 'chip chip-plain' : 'chip chip-absent'}
                          title={`${r.mandatory ? 'Mandatory' : 'Recommended'} · minimum ${r.minValidityDays} days remaining`}
                        >
                          {DOCUMENT_TYPE_SHORT[r.documentType]}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    {unconfirmed === 0 ? (
                      <span className="chip chip-valid">Confirmed</span>
                    ) : (
                      <span className="chip chip-neutral">{unconfirmed} to confirm</span>
                    )}
                  </td>
                  <td className="num text-right">{open || <span className="text-ink-3">—</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
