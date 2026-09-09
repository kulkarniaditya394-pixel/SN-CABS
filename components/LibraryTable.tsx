'use client';

import { useMemo, useState } from 'react';
import type { ControlledDocument, DocumentStatus, DocumentType } from '@/lib/types';
import { DOCUMENT_TYPE_LABEL, DOCUMENT_TYPE_ORDER, DOCUMENT_TYPE_SCOPE } from '@/lib/types';
import { currentDocumentIds, documentStatus, daysToExpiry } from '@/lib/engine/pack';
import { formatDate } from '@/lib/engine/dates';
import { DOCUMENT_STATUS_CHIP, DOCUMENT_STATUS_LABEL } from '@/lib/ui';

interface Props {
  documents: ControlledDocument[];
  productNames: Record<string, string>;
  marketNames: Record<string, string>;
  asOf: string;
}

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'expired', label: 'Expired' },
  { value: 'expiring_30', label: 'Under 30 days' },
  { value: 'expiring_60', label: 'Under 60 days' },
  { value: 'valid', label: 'Valid' },
  { value: 'superseded', label: 'Superseded' },
];

export function LibraryTable({ documents, productNames, marketNames, asOf }: Props) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState<'all' | DocumentType>('all');
  const [market, setMarket] = useState('all');
  const [status, setStatus] = useState('all');

  const currentIds = useMemo(() => currentDocumentIds(documents), [documents]);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return documents
      .map((doc) => ({
        doc,
        status: documentStatus(doc, asOf),
        days: daysToExpiry(doc, asOf),
        current: currentIds.has(doc.id),
      }))
      .filter((row) => {
        if (type !== 'all' && row.doc.type !== type) return false;
        if (market !== 'all') {
          if (market === 'universal' ? row.doc.market !== null : row.doc.market !== market) {
            return false;
          }
        }
        if (status === 'superseded' && row.current) return false;
        if (status !== 'all' && status !== 'superseded' && row.status !== status) return false;
        if (!needle) return true;
        const haystack = [
          row.doc.title,
          row.doc.fileRef,
          row.doc.issuingAuthority,
          row.doc.version,
          row.doc.productId ? (productNames[row.doc.productId] ?? '') : '',
          row.doc.market ? (marketNames[row.doc.market] ?? '') : '',
          DOCUMENT_TYPE_LABEL[row.doc.type],
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(needle);
      })
      .sort((a, b) => {
        // Most urgent first: expired, then the nearest expiry, then undated.
        if (a.days === null && b.days === null) return a.doc.title < b.doc.title ? -1 : 1;
        if (a.days === null) return 1;
        if (b.days === null) return -1;
        return a.days - b.days;
      });
  }, [documents, query, type, market, status, asOf, currentIds, productNames, marketNames]);

  const tally = useMemo(() => {
    const out: Record<DocumentStatus, number> = {
      valid: 0,
      expiring_60: 0,
      expiring_30: 0,
      expired: 0,
    };
    // Superseded issues are history, not outstanding work.
    for (const row of rows) if (row.current) out[row.status] += 1;
    return out;
  }, [rows]);

  const marketOptions = useMemo(
    () => [...new Set(documents.map((d) => d.market).filter((m): m is string => Boolean(m)))].sort(),
    [documents],
  );

  return (
    <>
      <div className="flex flex-wrap items-end gap-3 border-b border-rule bg-surface px-6 py-3">
        <div className="min-w-[220px] flex-1">
          <label className="field-label" htmlFor="lib-search">
            Search
          </label>
          <input
            id="lib-search"
            className="field"
            placeholder="Product, certificate, authority, file reference"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div>
          <label className="field-label" htmlFor="lib-type">
            Document type
          </label>
          <select
            id="lib-type"
            className="field"
            value={type}
            onChange={(e) => setType(e.target.value as 'all' | DocumentType)}
          >
            <option value="all">All types</option>
            {DOCUMENT_TYPE_ORDER.map((t) => (
              <option key={t} value={t}>
                {DOCUMENT_TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="lib-market">
            Destination
          </label>
          <select
            id="lib-market"
            className="field"
            value={market}
            onChange={(e) => setMarket(e.target.value)}
          >
            <option value="all">All destinations</option>
            <option value="universal">Universal (no destination)</option>
            {marketOptions.map((code) => (
              <option key={code} value={code}>
                {marketNames[code] ?? code}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="lib-status">
            Status
          </label>
          <select
            id="lib-status"
            className="field"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {STATUS_FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1.5 pb-1">
          <span className="chip chip-expired">{tally.expired} expired</span>
          <span className="chip chip-soon30">{tally.expiring_30} &lt; 30 d</span>
          <span className="chip chip-soon60">{tally.expiring_60} &lt; 60 d</span>
          <span className="chip chip-valid">{tally.valid} valid</span>
        </div>
      </div>

      <div className="overflow-x-auto bg-surface">
        <table className="grid-table">
          <thead>
            <tr>
              <th className="min-w-[300px]">Document</th>
              <th className="w-[118px]">Type</th>
              <th className="w-[120px]">Destination</th>
              <th className="w-[64px]">Version</th>
              <th className="w-[104px]">Issued</th>
              <th className="w-[104px]">Expires</th>
              <th className="w-[78px] text-right">Days</th>
              <th className="w-[132px]">Status</th>
              <th className="min-w-[190px]">Issuing authority</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ doc, status: docStatus, days, current }) => (
              <tr
                key={doc.id}
                className="stripe"
                style={{
                  ['--stripe' as string]: current
                    ? {
                        valid: 'var(--valid-br)',
                        expiring_60: 'var(--soon60-fg)',
                        expiring_30: 'var(--soon30-fg)',
                        expired: 'var(--expired-fg)',
                      }[docStatus]
                    : 'transparent',
                  opacity: current ? 1 : 0.62,
                }}
              >
                <td>
                  <div className="font-medium text-ink">{doc.title}</div>
                  <div className="num mt-0.5 text-tiny text-ink-3">{doc.fileRef}</div>
                </td>
                <td>
                  <div className="text-tiny">{DOCUMENT_TYPE_LABEL[doc.type]}</div>
                  <div className="mt-0.5 font-mono text-micro uppercase text-ink-3">
                    {DOCUMENT_TYPE_SCOPE[doc.type].replace('_', ' + ')}
                  </div>
                </td>
                <td>
                  {doc.market ? (
                    marketNames[doc.market] ?? doc.market
                  ) : (
                    <span className="text-ink-3">Universal</span>
                  )}
                </td>
                <td className="num">
                  {doc.version}
                  {!current && (
                    <div className="mt-0.5 font-mono text-micro uppercase text-ink-3">
                      superseded
                    </div>
                  )}
                </td>
                <td className="num text-tiny">{formatDate(doc.issueDate)}</td>
                <td className="num text-tiny">{formatDate(doc.expiryDate)}</td>
                <td className="num text-right">
                  {days === null ? <span className="text-ink-3">—</span> : days}
                </td>
                <td>
                  <span className={DOCUMENT_STATUS_CHIP[docStatus]}>
                    {DOCUMENT_STATUS_LABEL[docStatus]}
                  </span>
                </td>
                <td className="text-tiny text-ink-2">{doc.issuingAuthority}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="px-6 py-10 text-data text-ink-2">
            No controlled documents match these filters.
          </div>
        )}
      </div>
    </>
  );
}
