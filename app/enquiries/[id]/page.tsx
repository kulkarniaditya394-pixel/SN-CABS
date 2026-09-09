import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Crumb, PageHeader, Stat, StatStrip } from '@/components/Chrome';
import { DraftPanel } from '@/components/DraftPanel';
import { ClassifyForm } from '@/components/ClassifyForm';
import { DOCUMENT_TYPE_LABEL, DOCUMENT_TYPE_SCOPE } from '@/lib/types';
import { RELEASER, TEAM_BY_NAME } from '@/lib/data/company';
import { MARKETS } from '@/lib/data/markets';
import { PRODUCTS, PRODUCT_BY_ID, productLabel } from '@/lib/data/products';
import { asOfDate, getEnquiry, packFor } from '@/lib/data/store';
import { formatDate } from '@/lib/engine/dates';
import { renderTemplateDraft, renderTemplateSummary } from '@/lib/engine/draft';
import {
  OUTCOME_CHIP,
  OUTCOME_LABEL,
  OUTCOME_STRIPE,
  READINESS_CHIP,
  READINESS_LABEL,
  STAGE_LABEL,
  URGENCY_CHIP,
} from '@/lib/ui';

export const dynamic = 'force-dynamic';

export default function EnquiryPage({ params }: { params: { id: string } }) {
  const enquiry = getEnquiry(params.id);
  if (!enquiry) notFound();

  const asOf = asOfDate();
  const pack = packFor(enquiry, asOf);
  const owner = TEAM_BY_NAME.get(enquiry.assignedTo);
  const summary = renderTemplateSummary(enquiry, pack);

  const findings = [...pack.expired, ...pack.insufficient, ...pack.missing, ...pack.expiringSoon];

  return (
    <>
      <PageHeader
        eyebrow={`Enquiry · ${enquiry.reference}`}
        title={enquiry.buyerCompany}
        meta={
          <>
            <Crumb href="/">Pipeline</Crumb>
            <span className="px-1.5 text-ink-3">/</span>
            {enquiry.buyerName} · {enquiry.buyerEmail}
          </>
        }
        actions={
          <>
            <span className={URGENCY_CHIP[enquiry.urgency] ?? 'chip chip-plain'}>
              {enquiry.urgency}
            </span>
            <span className="chip chip-plain">{STAGE_LABEL[pack.stage]}</span>
            {pack.stage !== 'unclassified' && (
              <span className={READINESS_CHIP[pack.readiness]}>
                {READINESS_LABEL[pack.readiness]}
              </span>
            )}
          </>
        }
      />

      <StatStrip>
        <Stat
          label="Received"
          value={`${pack.daysSinceReceived} d`}
          tone={pack.daysSinceReceived > 7 ? 'var(--soon30-fg)' : undefined}
          note={formatDate(enquiry.receivedAt)}
        />
        <Stat
          label="Destination"
          value={pack.market?.regulatorAbbrev ?? '—'}
          note={pack.market?.country ?? 'not classified'}
        />
        <Stat
          label="Requirements"
          value={`${pack.satisfiedCount}/${pack.totalRequirements}`}
          tone={pack.blockers.length ? 'var(--expired-fg)' : undefined}
          note="clean against the rule pack"
        />
        <Stat
          label="Blockers"
          value={pack.blockers.length}
          tone={pack.blockers.length ? 'var(--expired-fg)' : 'var(--valid-fg)'}
          note="mandatory items outstanding"
        />
        <Stat
          label="Pack size"
          value={pack.packDocuments.length}
          note={`${pack.totalPages} pages ready`}
        />
        <Stat
          label="Buyer closes"
          value={pack.daysToDeadline === null ? '—' : `${pack.daysToDeadline} d`}
          tone={
            pack.daysToDeadline !== null && pack.daysToDeadline <= 7
              ? 'var(--expired-fg)'
              : undefined
          }
          note={enquiry.deadline ? formatDate(enquiry.deadline) : 'no stated deadline'}
        />
      </StatStrip>

      <div className="grid grid-cols-1 gap-px bg-rule xl:grid-cols-[minmax(0,1fr)_460px]">
        {/* ---------------- Left: classification and findings ---------------- */}
        <div className="flex min-w-0 flex-col gap-px bg-rule">
          <section className="bg-surface">
            <div className="panel-head">
              <span className="panel-title">Classification</span>
              <span className="eyebrow">Computed {formatDate(asOf)}</span>
            </div>
            <p className="border-b border-rule px-4 py-3 text-data leading-relaxed text-ink-2">
              {summary}
            </p>
            <dl className="grid grid-cols-2 gap-px bg-rule sm:grid-cols-4">
              {[
                ['Buyer type', enquiry.buyerType],
                ['Owner', `${enquiry.assignedTo}${owner ? ` (${owner.initials})` : ''}`],
                ['Classified', enquiry.classifiedAt ? formatDate(enquiry.classifiedAt) : 'Not yet'],
                ['Regulator', pack.market?.regulator ?? '—'],
              ].map(([label, value]) => (
                <div key={label} className="bg-surface px-4 py-2.5">
                  <dt className="eyebrow">{label}</dt>
                  <dd className="mt-0.5 text-tiny text-ink">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-rule px-4 py-3">
              <div className="eyebrow">Products requested</div>
              {enquiry.productIds.length === 0 ? (
                <p className="mt-1 text-tiny text-ink-3">
                  Nothing identified yet — set the market and products below to compute the pack.
                </p>
              ) : (
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {enquiry.productIds.map((id) => {
                    const product = PRODUCT_BY_ID.get(id);
                    return (
                      <li key={id} className="chip chip-plain">
                        {product ? `${productLabel(product)} · ${product.code}` : id}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          {pack.stage === 'unclassified' && (
            <section className="bg-surface">
              <div className="panel-head">
                <span className="panel-title">Classify this enquiry</span>
                <span className="eyebrow">Sets the rule pack</span>
              </div>
              <ClassifyForm
                enquiryId={enquiry.id}
                markets={MARKETS.map((m) => ({
                  code: m.code,
                  country: m.country,
                  regulator: m.regulatorAbbrev,
                }))}
                products={PRODUCTS.map((p) => ({
                  id: p.id,
                  label: productLabel(p),
                  code: p.code,
                }))}
              />
            </section>
          )}

          <section className="bg-surface">
            <div className="panel-head">
              <span className="panel-title">Required document set</span>
              <span className="eyebrow">
                {pack.market ? `${pack.market.regulatorAbbrev} rule pack` : 'No market set'}
              </span>
            </div>
            {pack.results.length === 0 ? (
              <p className="px-4 py-6 text-data text-ink-2">
                No requirements have been computed. Set the destination market and the products
                requested and the set appears here immediately.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="grid-table">
                  <thead>
                    <tr>
                      <th className="min-w-[240px]">Requirement</th>
                      <th className="w-[104px]">Weight</th>
                      <th className="w-[120px]">Finding</th>
                      <th className="min-w-[210px]">Document on file</th>
                      <th className="w-[96px]">Expires</th>
                      <th className="w-[70px] text-right">Days</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pack.results.map((result) => {
                      const product = result.productId
                        ? PRODUCT_BY_ID.get(result.productId)
                        : null;
                      return (
                        <tr
                          key={`${result.key}-${result.requirement.documentType}`}
                          className="stripe"
                          style={{ ['--stripe' as string]: OUTCOME_STRIPE[result.outcome] }}
                        >
                          <td>
                            <div className="font-medium text-ink">
                              {DOCUMENT_TYPE_LABEL[result.requirement.documentType]}
                            </div>
                            <div className="mt-0.5 text-tiny text-ink-3">
                              {product
                                ? productLabel(product)
                                : DOCUMENT_TYPE_SCOPE[result.requirement.documentType] === 'site'
                                  ? 'Manufacturing site'
                                  : '—'}
                            </div>
                          </td>
                          <td>
                            <span
                              className={
                                result.requirement.mandatory ? 'chip chip-neutral' : 'chip chip-plain'
                              }
                            >
                              {result.requirement.mandatory ? 'Mandatory' : 'Recommended'}
                            </span>
                            {result.requirement.minValidityDays > 0 && (
                              <div className="num mt-1 text-tiny text-ink-3">
                                min {result.requirement.minValidityDays} d
                              </div>
                            )}
                          </td>
                          <td>
                            <span className={OUTCOME_CHIP[result.outcome]}>
                              {OUTCOME_LABEL[result.outcome]}
                            </span>
                          </td>
                          <td>
                            {result.document ? (
                              <>
                                <div className="text-tiny text-ink">{result.document.title}</div>
                                <div className="num mt-0.5 text-tiny text-ink-3">
                                  v{result.document.version} · {result.document.pages} pp
                                  {result.superseded.length > 0 &&
                                    ` · ${result.superseded.length} superseded`}
                                </div>
                              </>
                            ) : (
                              <span className="text-tiny text-ink-3">Nothing on file</span>
                            )}
                          </td>
                          <td className="num text-tiny">
                            {result.document ? formatDate(result.document.expiryDate) : '—'}
                          </td>
                          <td className="num text-right">
                            {result.daysToExpiry === null ? (
                              <span className="text-ink-3">—</span>
                            ) : (
                              result.daysToExpiry
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {findings.length > 0 && (
            <section className="bg-surface">
              <div className="panel-head">
                <span className="panel-title">Findings the reply must account for</span>
                <span className="eyebrow">Computed, not inferred</span>
              </div>
              <ul>
                {findings.map((result) => (
                  <li
                    key={`finding-${result.key}-${result.requirement.documentType}`}
                    className="stripe border-b border-rule px-4 py-2.5 last:border-b-0"
                    style={{ ['--stripe' as string]: OUTCOME_STRIPE[result.outcome] }}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={OUTCOME_CHIP[result.outcome]}>
                        {OUTCOME_LABEL[result.outcome]}
                      </span>
                      <span className="text-data font-medium text-ink">
                        {DOCUMENT_TYPE_LABEL[result.requirement.documentType]}
                        {result.productId
                          ? ` — ${PRODUCT_BY_ID.get(result.productId)?.inn ?? result.productId}`
                          : ''}
                      </span>
                      {!result.requirement.mandatory && (
                        <span className="chip chip-plain">Recommended</span>
                      )}
                    </div>
                    <p className="mt-1 text-tiny text-ink-2">{result.reason}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="bg-surface">
            <div className="panel-head">
              <span className="panel-title">Assembled pack</span>
              <span className="eyebrow">
                {pack.packDocuments.length} documents · {pack.totalPages} pages
              </span>
            </div>
            {pack.packDocuments.length === 0 ? (
              <p className="px-4 py-6 text-data text-ink-2">
                Nothing can be assembled yet.
              </p>
            ) : (
              <ol className="text-data">
                {pack.packDocuments.map((document, index) => (
                  <li
                    key={document.id}
                    className="flex items-baseline gap-3 border-b border-rule px-4 py-2 last:border-b-0"
                  >
                    <span className="num w-6 shrink-0 text-tiny text-ink-3">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-ink">{document.title}</span>
                      <span className="num mt-0.5 block text-tiny text-ink-3">
                        {document.fileRef}
                      </span>
                    </span>
                    <span className="num shrink-0 text-tiny text-ink-3">
                      v{document.version} · {formatDate(document.expiryDate)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* ---------------- Right: original enquiry and the draft ---------------- */}
        <div className="flex min-w-0 flex-col gap-px bg-rule">
          <section className="bg-surface">
            <div className="panel-head">
              <span className="panel-title">Enquiry as received</span>
              <span className="num eyebrow">{formatDate(enquiry.receivedAt)}</span>
            </div>
            <div className="px-4 py-3">
              <div className="text-data font-medium text-ink">{enquiry.subject}</div>
              <div className="mt-0.5 text-tiny text-ink-3">
                From {enquiry.buyerName} &lt;{enquiry.buyerEmail}&gt;
              </div>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-tiny leading-relaxed text-ink-2">
                {enquiry.body}
              </pre>
            </div>
          </section>

          <DraftPanel
            enquiryId={enquiry.id}
            initialDraft={enquiry.draft ?? renderTemplateDraft(enquiry, pack)}
            blockerCount={pack.blockers.length}
            gapCount={pack.missing.length + pack.expired.length + pack.insufficient.length}
            released={
              enquiry.review
                ? {
                    by: enquiry.review.releasedBy,
                    on: formatDate(enquiry.review.releasedAt),
                    note: enquiry.review.note,
                  }
                : null
            }
            sentAt={enquiry.sentAt ? formatDate(enquiry.sentAt) : null}
            reviewerName={RELEASER.name}
          />

          {pack.market && (
            <section className="bg-surface">
              <div className="panel-head">
                <span className="panel-title">{pack.market.country} rule pack</span>
                <Link
                  href={`/markets/${pack.market.code}`}
                  className="eyebrow text-brand hover:underline"
                >
                  Open
                </Link>
              </div>
              <div className="space-y-2.5 px-4 py-3 text-tiny leading-relaxed text-ink-2">
                <p>{pack.market.channelNote}</p>
                <p>{pack.market.legalisationNote}</p>
                {pack.hasUnconfirmedRules && (
                  <p className="border-l-2 border-[#bccedd] pl-2.5">
                    Part of this set is recorded as typical for{' '}
                    {pack.market.regulatorAbbrev} and is marked for RA confirmation before first
                    use. Your regulatory team has the final say on what actually goes out — which is
                    why this pack stops here until someone releases it.
                  </p>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
