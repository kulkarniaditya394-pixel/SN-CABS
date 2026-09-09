import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import { Rail } from '@/components/Rail';
import { COMPANY } from '@/lib/data/company';
import { MARKETS } from '@/lib/data/markets';
import { asOfDate, listDocuments, listEnquiriesWithPacks } from '@/lib/data/store';
import { currentDocumentIds, documentStatus } from '@/lib/engine/pack';
import { formatDate } from '@/lib/engine/dates';

export const metadata: Metadata = {
  title: 'DOSSIER — Kalyx Pharma Exports',
  description:
    'Export enquiry response and controlled document assembly for Kalyx Pharma Exports Pvt. Ltd.',
};

export const dynamic = 'force-dynamic';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const asOf = asOfDate();
  const rows = listEnquiriesWithPacks(asOf);
  const open = rows.filter((r) => r.pack.stage !== 'sent');
  const flagged = rows.filter((r) => r.pack.stage === 'gaps_flagged');
  const awaiting = rows.filter((r) => r.pack.stage === 'awaiting_review');
  const released = rows.filter((r) => r.pack.stage === 'released');
  const documents = listDocuments();
  const currentIds = currentDocumentIds(documents);
  const attention = documents.filter(
    (d) => currentIds.has(d.id) && documentStatus(d, asOf) !== 'valid',
  ).length;

  return (
    <html lang="en-IN">
      <body>
        <div className="flex min-h-screen">
          <aside
            className="sticky top-0 hidden h-screen w-[228px] shrink-0 flex-col overflow-y-auto md:flex"
            style={{ background: 'var(--brand-ink)' }}
          >
            <Link href="/" className="block px-4 pb-4 pt-5">
              <div className="font-mono text-[1.0625rem] font-semibold tracking-[0.22em] text-white">
                DOSSIER
              </div>
              <div className="mt-1 text-tiny leading-tight text-[#8fa6bb]">
                {COMPANY.shortName}
                <br />
                Export Desk
              </div>
            </Link>
            <div className="mx-4 border-t border-[#1d4260]" />
            <Rail
              sections={[
                {
                  heading: 'Pipeline',
                  items: [
                    { href: '/', label: 'All enquiries', count: open.length },
                    {
                      href: '/pipeline/gaps',
                      label: 'Gaps flagged',
                      count: flagged.length,
                      alert: flagged.length > 0,
                    },
                    { href: '/pipeline/review', label: 'Awaiting review', count: awaiting.length },
                    { href: '/pipeline/released', label: 'Released', count: released.length },
                  ],
                },
                {
                  heading: 'Controlled records',
                  items: [
                    {
                      href: '/library',
                      label: 'Document library',
                      count: attention,
                      alert: attention > 0,
                    },
                    { href: '/markets', label: 'Market rule packs', count: MARKETS.length },
                  ],
                },
                {
                  heading: 'Actions',
                  items: [{ href: '/enquiries/new', label: 'Log new enquiry' }],
                },
              ]}
            />
            <div className="mt-auto px-4 py-4 text-[0.625rem] leading-relaxed text-[#61788c]">
              <div className="font-mono uppercase tracking-[0.09em]">Working date</div>
              <div className="num mt-0.5 text-[#9db3c6]">{formatDate(asOf)}</div>
              <div className="mt-3">
                {COMPANY.accreditations.join(' · ')} certified site
                <br />
                Ankleshwar, Gujarat
              </div>
            </div>
          </aside>

          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </body>
    </html>
  );
}
