import { PageHeader, Stat, StatStrip } from '@/components/Chrome';
import { LibraryTable } from '@/components/LibraryTable';
import { MARKETS } from '@/lib/data/markets';
import { PRODUCTS, productLabel } from '@/lib/data/products';
import { asOfDate, listDocuments } from '@/lib/data/store';
import { currentDocumentIds, documentStatus } from '@/lib/engine/pack';
import { formatDate } from '@/lib/engine/dates';

export const dynamic = 'force-dynamic';

export default function LibraryPage() {
  const asOf = asOfDate();
  const documents = listDocuments();

  // Superseded issues stay on file as history. Only the current issue of each
  // series represents work the desk has to do anything about.
  const currentIds = currentDocumentIds(documents);
  const current = documents.filter((d) => currentIds.has(d.id));
  const statuses = current.map((d) => documentStatus(d, asOf));
  const count = (s: string) => statuses.filter((x) => x === s).length;
  const pages = documents.reduce((sum, d) => sum + d.pages, 0);

  const productNames = Object.fromEntries(PRODUCTS.map((p) => [p.id, productLabel(p)]));
  const marketNames = Object.fromEntries(MARKETS.map((m) => [m.code, m.country]));

  return (
    <>
      <PageHeader
        eyebrow="Controlled records"
        title="Document library"
        meta={
          <span className="block max-w-prose">
            Every certificate, analysis and specification held by the export desk, sorted by
            remaining validity. Superseded issues stay on file and are shown dimmed; only the latest
            version of a series is used when a pack is computed.
          </span>
        }
      />

      <StatStrip>
        <Stat
          label="Current issues"
          value={current.length}
          note={`${documents.length - current.length} superseded · ${pages} pages on file`}
        />
        <Stat
          label="Expired"
          value={count('expired')}
          tone={count('expired') ? 'var(--expired-fg)' : undefined}
          note="renewal outstanding"
        />
        <Stat
          label="Under 30 days"
          value={count('expiring_30')}
          tone={count('expiring_30') ? 'var(--soon30-fg)' : undefined}
          note="renew before despatch"
        />
        <Stat
          label="Under 60 days"
          value={count('expiring_60')}
          tone={count('expiring_60') ? 'var(--soon60-fg)' : undefined}
          note="watch list"
        />
        <Stat label="Valid" value={count('valid')} note="no action" />
        <Stat
          label="Destinations"
          value={new Set(documents.map((d) => d.market).filter(Boolean)).size}
          note={`checked ${formatDate(asOf)}`}
        />
      </StatStrip>

      <LibraryTable
        documents={documents}
        productNames={productNames}
        marketNames={marketNames}
        asOf={asOf}
      />
    </>
  );
}
