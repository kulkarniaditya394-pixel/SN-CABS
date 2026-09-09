'use client';

import { useMemo, useState, useTransition } from 'react';
import type { BuyerType, ControlledDocument, Enquiry, Urgency } from '@/lib/types';
import { DOCUMENT_TYPE_LABEL, DOCUMENT_TYPE_SCOPE } from '@/lib/types';
import { createEnquiryAction } from '@/app/actions';
import { TEAM } from '@/lib/data/company';
import { MARKETS, MARKET_BY_CODE } from '@/lib/data/markets';
import { PRODUCTS, PRODUCT_BY_ID, productLabel } from '@/lib/data/products';
import { computePack } from '@/lib/engine/pack';
import { formatDate } from '@/lib/engine/dates';
import {
  OUTCOME_CHIP,
  OUTCOME_LABEL,
  OUTCOME_STRIPE,
  READINESS_CHIP,
  READINESS_LABEL,
} from '@/lib/ui';

const BUYER_TYPES: BuyerType[] = ['Distributor', 'Tender agent', 'Direct / hospital group'];
const URGENCIES: Urgency[] = ['Routine', 'Priority', 'Tender deadline'];

/**
 * The pack shown while the form is being filled in is computed by the same
 * engine the server uses, in the browser, on every keystroke. What the desk
 * sees here is what the enquiry will hold the moment it is logged.
 */
export function NewEnquiryForm({
  library,
  asOf,
}: {
  /** The live controlled library, as the server holds it. */
  library: ControlledDocument[];
  /** The desk's working date, so the preview and the server agree exactly. */
  asOf: string;
}) {

  const [buyerCompany, setBuyerCompany] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerType, setBuyerType] = useState<BuyerType>('Distributor');
  const [market, setMarket] = useState('');
  const [productIds, setProductIds] = useState<string[]>([]);
  const [urgency, setUrgency] = useState<Urgency>('Routine');
  const [deadline, setDeadline] = useState('');
  const [assignedTo, setAssignedTo] = useState(TEAM[0]!.name);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [pending, startTransition] = useTransition();

  const toggleProduct = (id: string) =>
    setProductIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );

  const pack = useMemo(() => {
    const draftEnquiry: Enquiry = {
      id: 'preview',
      reference: 'KPE/ENQ/····',
      receivedAt: asOf,
      buyerName,
      buyerCompany,
      buyerEmail,
      buyerType,
      market: market || null,
      productIds,
      urgency,
      deadline: deadline || null,
      assignedTo,
      classifiedAt: market ? asOf : null,
      review: null,
      sentAt: null,
      subject,
      body,
      draft: null,
    };
    return computePack({
      enquiry: draftEnquiry,
      market: market ? (MARKET_BY_CODE.get(market) ?? null) : null,
      products: productIds
        .map((id) => PRODUCT_BY_ID.get(id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
      library,
      asOf,
    });
  }, [
    asOf,
    library,
    assignedTo,
    body,
    buyerCompany,
    buyerEmail,
    buyerName,
    buyerType,
    deadline,
    market,
    productIds,
    subject,
    urgency,
  ]);

  const ready = Boolean(buyerCompany && buyerName && market && productIds.length > 0);
  const marketRecord = market ? MARKET_BY_CODE.get(market) : undefined;

  return (
    <div className="grid grid-cols-1 gap-px bg-rule xl:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
      {/* ---------------- Form ---------------- */}
      <form
        className="bg-surface"
        onSubmit={(event) => {
          event.preventDefault();
          if (!ready) return;
          startTransition(async () => {
            await createEnquiryAction({
              buyerName,
              buyerCompany,
              buyerEmail: buyerEmail || `enquiries@${buyerCompany.toLowerCase().replace(/[^a-z0-9]+/g, '')}.com`,
              buyerType,
              market,
              productIds,
              urgency,
              deadline: deadline || null,
              assignedTo,
              subject:
                subject ||
                `Enquiry — ${
                  productIds.length === 1
                    ? (PRODUCT_BY_ID.get(productIds[0]!)?.inn ?? 'export range')
                    : `${productIds.length} products`
                }`,
              body: body || 'Received by telephone and logged by the export desk.',
            });
          });
        }}
      >
        <div className="panel-head">
          <span className="panel-title">Enquiry details</span>
          <span className="eyebrow">Received {formatDate(asOf)}</span>
        </div>

        <div className="grid gap-3 px-4 py-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="ne-company">
              Buyer company
            </label>
            <input
              id="ne-company"
              className="field"
              required
              value={buyerCompany}
              onChange={(e) => setBuyerCompany(e.target.value)}
              placeholder="Rift Valley Pharmaceuticals Ltd"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="ne-name">
              Contact
            </label>
            <input
              id="ne-name"
              className="field"
              required
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Josphat Kimani"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="ne-email">
              Email
            </label>
            <input
              id="ne-email"
              className="field"
              type="email"
              value={buyerEmail}
              onChange={(e) => setBuyerEmail(e.target.value)}
              placeholder="j.kimani@riftvalleypharma.co.ke"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="ne-buyertype">
              Buyer type
            </label>
            <select
              id="ne-buyertype"
              className="field"
              value={buyerType}
              onChange={(e) => setBuyerType(e.target.value as BuyerType)}
            >
              {BUYER_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="ne-market">
              Destination market
            </label>
            <select
              id="ne-market"
              className="field"
              required
              value={market}
              onChange={(e) => setMarket(e.target.value)}
            >
              <option value="">Select a market</option>
              {MARKETS.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.country} — {m.regulatorAbbrev}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="ne-urgency">
              Urgency
            </label>
            <select
              id="ne-urgency"
              className="field"
              value={urgency}
              onChange={(e) => setUrgency(e.target.value as Urgency)}
            >
              {URGENCIES.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="ne-deadline">
              Buyer closing date
            </label>
            <input
              id="ne-deadline"
              className="field"
              type="date"
              value={deadline}
              min={asOf}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="ne-owner">
              Assign to
            </label>
            <select
              id="ne-owner"
              className="field"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
            >
              {TEAM.filter((m) => !m.canRelease).map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name} — {m.role}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border-t border-rule px-4 py-3">
          <span className="field-label">Products requested</span>
          <div className="grid gap-x-4 gap-y-0.5 sm:grid-cols-2">
            {PRODUCTS.map((p) => (
              <label key={p.id} className="flex items-start gap-2 py-0.5 text-tiny text-ink">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={productIds.includes(p.id)}
                  onChange={() => toggleProduct(p.id)}
                />
                <span>
                  {productLabel(p)} <span className="num text-ink-3">{p.code}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="grid gap-3 border-t border-rule px-4 py-3">
          <div>
            <label className="field-label" htmlFor="ne-subject">
              Subject line
            </label>
            <input
              id="ne-subject"
              className="field"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Enquiry — antibiotics range"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="ne-body">
              Enquiry text
            </label>
            <textarea
              id="ne-body"
              className="field"
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Paste the buyer's message, or note how the enquiry arrived."
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-rule bg-sunken px-4 py-3">
          <button type="submit" className="btn btn-primary" disabled={!ready || pending}>
            {pending ? 'Logging…' : 'Log enquiry and open it'}
          </button>
          <span className="text-tiny text-ink-3">
            {ready
              ? 'The pack on the right is what the enquiry will hold.'
              : 'Company, contact, market and at least one product are needed.'}
          </span>
        </div>
      </form>

      {/* ---------------- Live pack ---------------- */}
      <section className="bg-surface">
        <div className="panel-head">
          <span className="panel-title">Computed pack</span>
          <span className="eyebrow">
            {marketRecord ? `${marketRecord.regulatorAbbrev} rule pack` : 'Awaiting a market'}
          </span>
        </div>

        {!market || productIds.length === 0 ? (
          <p className="px-4 py-8 text-data text-ink-2">
            Choose a destination and one or more products. The required document set, the state of
            every certificate on file, and the gaps are computed here as you type — the same code
            that runs on the server, not a preview of it.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-px border-b border-rule bg-rule sm:grid-cols-4">
              {[
                { label: 'Status', node: <span className={READINESS_CHIP[pack.readiness]}>{READINESS_LABEL[pack.readiness]}</span> },
                { label: 'Clean', node: <span className="num">{pack.satisfiedCount}/{pack.totalRequirements}</span> },
                { label: 'Blockers', node: <span className="num" style={pack.blockers.length ? { color: 'var(--expired-fg)' } : undefined}>{pack.blockers.length}</span> },
                { label: 'Pack', node: <span className="num">{pack.packDocuments.length} docs · {pack.totalPages} pp</span> },
              ].map((cell) => (
                <div key={cell.label} className="bg-surface px-4 py-2.5">
                  <div className="eyebrow">{cell.label}</div>
                  <div className="mt-1 text-data">{cell.node}</div>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="grid-table">
                <thead>
                  <tr>
                    <th className="min-w-[220px]">Requirement</th>
                    <th className="w-[118px]">Finding</th>
                    <th className="min-w-[180px]">On file</th>
                    <th className="w-[92px]">Expires</th>
                    <th className="w-[62px] text-right">Days</th>
                  </tr>
                </thead>
                <tbody>
                  {pack.results.map((result) => {
                    const product = result.productId ? PRODUCT_BY_ID.get(result.productId) : null;
                    return (
                      <tr
                        key={`${result.key}-${result.requirement.documentType}`}
                        className="stripe"
                        style={{ ['--stripe' as string]: OUTCOME_STRIPE[result.outcome] }}
                      >
                        <td>
                          <div className="text-ink">
                            {DOCUMENT_TYPE_LABEL[result.requirement.documentType]}
                          </div>
                          <div className="mt-0.5 text-tiny text-ink-3">
                            {product
                              ? productLabel(product)
                              : DOCUMENT_TYPE_SCOPE[result.requirement.documentType] === 'site'
                                ? 'Manufacturing site'
                                : '—'}
                            {result.requirement.mandatory ? '' : ' · recommended'}
                          </div>
                        </td>
                        <td>
                          <span className={OUTCOME_CHIP[result.outcome]}>
                            {OUTCOME_LABEL[result.outcome]}
                          </span>
                        </td>
                        <td className="text-tiny">
                          {result.document ? (
                            <>
                              <span className="text-ink">v{result.document.version}</span>
                              <span className="text-ink-3"> · {result.document.pages} pp</span>
                            </>
                          ) : (
                            <span className="text-ink-3">Nothing on file</span>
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

            {pack.blockers.length > 0 && (
              <div className="border-t border-rule px-4 py-3">
                <div className="eyebrow">Would block release today</div>
                <ul className="mt-1.5 space-y-1 text-tiny text-ink-2">
                  {pack.blockers.map((b) => (
                    <li key={`b-${b.key}-${b.requirement.documentType}`}>{b.reason}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
