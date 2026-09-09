import Link from 'next/link';
import { PageHeader, Stat, StatStrip } from '@/components/Chrome';
import { PipelineTable } from '@/components/PipelineTable';
import { asOfDate, listEnquiriesWithPacks } from '@/lib/data/store';
import { formatDate } from '@/lib/engine/dates';
import { STAGE_ORDER, STAGE_SHORT } from '@/lib/ui';

export const dynamic = 'force-dynamic';

export default function DashboardPage() {
  const asOf = asOfDate();
  const rows = listEnquiriesWithPacks(asOf);

  const open = rows.filter((r) => r.pack.stage !== 'sent');
  const blocked = rows.filter((r) => r.pack.blockers.length > 0);
  const awaiting = rows.filter((r) => r.pack.stage === 'awaiting_review');
  const released = rows.filter((r) => r.pack.stage === 'released');
  const unclassified = rows.filter((r) => r.pack.stage === 'unclassified');

  const openAges = open.map((r) => r.pack.daysSinceReceived);
  const oldest = openAges.length ? Math.max(...openAges) : 0;
  const meanAge = openAges.length
    ? Math.round((openAges.reduce((a, b) => a + b, 0) / openAges.length) * 10) / 10
    : 0;

  const counts = STAGE_ORDER.map((stage) => ({
    stage,
    rows: rows.filter((r) => r.pack.stage === stage),
  }));

  const urgent = rows
    .filter((r) => r.enquiry.deadline && r.pack.daysToDeadline !== null && r.pack.stage !== 'sent')
    .sort((a, b) => (a.pack.daysToDeadline ?? 0) - (b.pack.daysToDeadline ?? 0))
    .slice(0, 4);

  return (
    <>
      <PageHeader
        eyebrow="Export desk"
        title="Enquiry pipeline"
        meta={
          <>
            {open.length} open {open.length === 1 ? 'enquiry' : 'enquiries'} across{' '}
            {new Set(open.map((r) => r.enquiry.market).filter(Boolean)).size} markets · working date{' '}
            <span className="num">{formatDate(asOf)}</span>
          </>
        }
        actions={
          <Link href="/enquiries/new" className="btn btn-primary">
            Log new enquiry
          </Link>
        }
      />

      <StatStrip>
        <Stat label="Open" value={open.length} note="not yet despatched" />
        <Stat
          label="Blocked"
          value={blocked.length}
          tone={blocked.length ? 'var(--expired-fg)' : undefined}
          note="mandatory document gap"
        />
        <Stat label="Awaiting review" value={awaiting.length} note="pack assembled" />
        <Stat label="Released" value={released.length} note="cleared, not sent" />
        <Stat label="Unclassified" value={unclassified.length} note="market not set" />
        <Stat
          label="Oldest open"
          value={`${oldest} d`}
          tone={oldest > 7 ? 'var(--soon30-fg)' : undefined}
          note={`mean ${meanAge} d`}
        />
      </StatStrip>

      <div className="grid grid-cols-1 gap-px border-b border-rule bg-rule 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="bg-surface">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-rule px-6 py-2.5">
            <span className="eyebrow">Stage</span>
            {counts.map(({ stage, rows: stageRows }) => (
              <span key={stage} className="text-tiny text-ink-2">
                {STAGE_SHORT[stage]}{' '}
                <span className="num font-medium text-ink">{stageRows.length}</span>
              </span>
            ))}
          </div>
          <PipelineTable rows={rows} />
        </section>

        <aside className="bg-surface">
          <div className="panel-head">
            <span className="panel-title">Closing soonest</span>
            <span className="eyebrow">Buyer deadlines</span>
          </div>
          <ul>
            {urgent.map(({ enquiry, pack }) => (
              <li key={enquiry.id} className="border-b border-rule px-4 py-3 last:border-b-0">
                <div className="flex items-baseline justify-between gap-3">
                  <Link
                    href={`/enquiries/${enquiry.id}`}
                    className="num text-data font-medium text-brand hover:underline"
                  >
                    {enquiry.reference}
                  </Link>
                  <span
                    className="num text-data font-medium"
                    style={
                      (pack.daysToDeadline ?? 99) <= 7 ? { color: 'var(--expired-fg)' } : undefined
                    }
                  >
                    {pack.daysToDeadline} d
                  </span>
                </div>
                <div className="mt-0.5 text-tiny text-ink-2">{enquiry.buyerCompany}</div>
                <div className="mt-1.5 text-tiny text-ink-3">
                  {pack.blockers.length > 0
                    ? `${pack.blockers.length} mandatory ${
                        pack.blockers.length === 1 ? 'item' : 'items'
                      } outstanding`
                    : pack.stage === 'released'
                      ? 'Released — awaiting despatch'
                      : 'Pack assembled'}
                </div>
              </li>
            ))}
          </ul>

          <div className="panel-head border-t border-rule">
            <span className="panel-title">How this desk works</span>
          </div>
          <div className="space-y-2.5 px-4 py-3 text-tiny leading-relaxed text-ink-2">
            <p>
              Document requirements, expiry dates and gap findings on every screen are computed in
              code from the market rule packs and the controlled library. No part of that
              calculation is delegated to a language model.
            </p>
            <p>
              Claude drafts the wording of the reply once those facts are settled, and every draft
              and every assembled pack waits for a named reviewer to release it. DOSSIER does not
              send.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
