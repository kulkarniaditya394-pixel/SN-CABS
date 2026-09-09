'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { classifyAction } from '@/app/actions';

interface Props {
  enquiryId: string;
  markets: { code: string; country: string; regulator: string }[];
  products: { id: string; label: string; code: string }[];
}

export function ClassifyForm({ enquiryId, markets, products }: Props) {
  const router = useRouter();
  const [market, setMarket] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );

  return (
    <div className="px-4 py-3">
      <p className="mb-3 max-w-prose text-tiny text-ink-2">
        Setting the destination and the products applies that market&rsquo;s rule pack and computes
        the document set straight away.
      </p>

      <div className="max-w-xs">
        <label className="field-label" htmlFor="classify-market">
          Destination market
        </label>
        <select
          id="classify-market"
          className="field"
          value={market}
          onChange={(e) => setMarket(e.target.value)}
        >
          <option value="">Select a market</option>
          {markets.map((m) => (
            <option key={m.code} value={m.code}>
              {m.country} — {m.regulator}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3">
        <span className="field-label">Products requested</span>
        <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
          {products.map((p) => (
            <label key={p.id} className="flex items-start gap-2 py-0.5 text-tiny text-ink">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={selected.includes(p.id)}
                onChange={() => toggle(p.id)}
              />
              <span>
                {p.label} <span className="num text-ink-3">{p.code}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          className="btn btn-primary"
          disabled={pending || !market || selected.length === 0}
          onClick={() =>
            startTransition(async () => {
              await classifyAction(enquiryId, market, selected);
              router.refresh();
            })
          }
        >
          {pending ? 'Computing…' : 'Classify and compute pack'}
        </button>
        <span className="text-tiny text-ink-3">
          {selected.length} of {products.length} products selected
        </span>
      </div>
    </div>
  );
}
