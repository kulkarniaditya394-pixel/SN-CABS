import Link from 'next/link';
import type { Enquiry, EnquiryPack } from '@/lib/types';
import { PRODUCT_BY_ID } from '@/lib/data/products';
import { TEAM_BY_NAME } from '@/lib/data/company';
import { formatDate } from '@/lib/engine/dates';
import { READINESS_CHIP, READINESS_LABEL, READINESS_STRIPE, STAGE_LABEL, URGENCY_CHIP } from '@/lib/ui';

export interface PipelineRow {
  enquiry: Enquiry;
  pack: EnquiryPack;
}

function GapSummary({ pack }: { pack: EnquiryPack }) {
  const parts: { n: number; label: string; className: string }[] = [
    { n: pack.missing.length, label: 'not held', className: 'chip chip-absent' },
    { n: pack.expired.length, label: 'expired', className: 'chip chip-expired' },
    { n: pack.insufficient.length, label: 'short', className: 'chip chip-soon30' },
    { n: pack.expiringSoon.length, label: 'expiring', className: 'chip chip-soon60' },
  ].filter((p) => p.n > 0);

  if (parts.length === 0) {
    return <span className="text-tiny text-ink-3">—</span>;
  }

  return (
    <div className="flex flex-wrap gap-1">
      {parts.map((p) => (
        <span key={p.label} className={p.className}>
          {p.n} {p.label}
        </span>
      ))}
    </div>
  );
}

export function PipelineTable({ rows }: { rows: PipelineRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="px-6 py-10 text-data text-ink-2">
        No enquiries match this view.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="grid-table">
        <thead>
          <tr>
            <th className="w-[132px]">Reference</th>
            <th className="w-[62px] text-right">Age</th>
            <th className="min-w-[190px]">Buyer</th>
            <th className="w-[110px]">Market</th>
            <th className="min-w-[190px]">Products</th>
            <th className="w-[150px]">Stage</th>
            <th className="w-[110px]">Pack</th>
            <th className="min-w-[170px]">Findings</th>
            <th className="w-[96px]">Closing</th>
            <th className="w-[56px]" title="Owner">
              Own
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ enquiry, pack }) => {
            const owner = TEAM_BY_NAME.get(enquiry.assignedTo);
            const unclassified = pack.stage === 'unclassified';
            const overdueDeadline = pack.daysToDeadline !== null && pack.daysToDeadline <= 7;
            return (
              <tr
                key={enquiry.id}
                className="stripe"
                style={{
                  ['--stripe' as string]: unclassified
                    ? 'var(--rule-strong)'
                    : READINESS_STRIPE[pack.readiness],
                }}
              >
                <td>
                  <Link
                    href={`/enquiries/${enquiry.id}`}
                    className="num font-medium text-brand hover:underline"
                  >
                    {enquiry.reference}
                  </Link>
                  <div className="mt-0.5 text-tiny text-ink-3">{formatDate(enquiry.receivedAt)}</div>
                </td>
                <td className="num whitespace-nowrap text-right">
                  {pack.daysSinceReceived}
                  <span className="text-ink-3"> d</span>
                </td>
                <td>
                  <div className="truncate font-medium text-ink">{enquiry.buyerCompany}</div>
                  <div className="mt-0.5 text-tiny text-ink-3">
                    {enquiry.buyerName} · {enquiry.buyerType}
                  </div>
                </td>
                <td>
                  {pack.market ? (
                    <>
                      <div>{pack.market.country}</div>
                      <div className="mt-0.5 font-mono text-tiny text-ink-3">
                        {pack.market.regulatorAbbrev}
                      </div>
                    </>
                  ) : (
                    <span className="chip chip-absent">Not set</span>
                  )}
                </td>
                <td>
                  {enquiry.productIds.length === 0 ? (
                    <span className="text-tiny text-ink-3">Awaiting classification</span>
                  ) : (
                    <ul className="space-y-0.5">
                      {enquiry.productIds.map((id) => {
                        const product = PRODUCT_BY_ID.get(id);
                        return (
                          <li key={id} className="truncate">
                            {product ? `${product.inn} ${product.strength}` : id}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </td>
                <td>
                  <div className="text-tiny">{STAGE_LABEL[pack.stage]}</div>
                  <div className="mt-1">
                    <span className={URGENCY_CHIP[enquiry.urgency] ?? 'chip chip-plain'}>
                      {enquiry.urgency}
                    </span>
                  </div>
                </td>
                <td>
                  {unclassified ? (
                    <span className="chip chip-plain">Not computed</span>
                  ) : (
                    <span className={READINESS_CHIP[pack.readiness]}>
                      {READINESS_LABEL[pack.readiness]}
                    </span>
                  )}
                  {!unclassified && (
                    <div className="num mt-1 text-tiny text-ink-3">
                      {pack.satisfiedCount}/{pack.totalRequirements} clean
                    </div>
                  )}
                </td>
                <td>
                  <GapSummary pack={pack} />
                </td>
                <td className="num">
                  {enquiry.deadline ? (
                    <>
                      <div style={overdueDeadline ? { color: 'var(--expired-fg)' } : undefined}>
                        {pack.daysToDeadline} d
                      </div>
                      <div className="mt-0.5 text-tiny text-ink-3">
                        {formatDate(enquiry.deadline)}
                      </div>
                    </>
                  ) : (
                    <span className="text-ink-3">—</span>
                  )}
                </td>
                <td>
                  <span
                    className="num inline-flex h-6 w-6 items-center justify-center border border-rule-strong bg-sunken text-tiny"
                    title={enquiry.assignedTo}
                  >
                    {owner?.initials ?? '··'}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
