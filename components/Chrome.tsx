import Link from 'next/link';

export function PageHeader({
  eyebrow,
  title,
  meta,
  actions,
}: {
  eyebrow: React.ReactNode;
  title: string;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="border-b border-rule bg-surface px-6 py-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="eyebrow">{eyebrow}</div>
          <h1 className="mt-1 text-[1.375rem] font-semibold leading-tight tracking-[-0.02em] text-ink">
            {title}
          </h1>
          {meta && <div className="mt-1.5 text-data text-ink-2">{meta}</div>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

/** A single figure with a caption, used in the strip under a page header. */
export function Stat({
  label,
  value,
  tone,
  note,
}: {
  label: string;
  value: React.ReactNode;
  tone?: string;
  note?: string;
}) {
  return (
    <div className="border-r border-rule px-4 py-3 last:border-r-0">
      <div className="eyebrow">{label}</div>
      <div className="num mt-1 text-[1.375rem] leading-none" style={tone ? { color: tone } : undefined}>
        {value}
      </div>
      {note && <div className="mt-1 text-tiny text-ink-3">{note}</div>}
    </div>
  );
}

export function StatStrip({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 border-b border-rule bg-surface sm:grid-cols-3 lg:grid-cols-6">
      {children}
    </div>
  );
}

export function Crumb({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-ink-3 underline decoration-rule-strong underline-offset-2 hover:text-brand">
      {children}
    </Link>
  );
}

/** The review-status marker. Present on every enquiry, in both states. */
export function ReviewSeal({
  releasedBy,
  releasedAt,
  sentAt,
}: {
  releasedBy?: string;
  releasedAt?: string;
  sentAt?: string | null;
}) {
  if (!releasedBy) {
    return (
      <div
        className="flex items-center gap-2 border px-3 py-2"
        style={{
          borderColor: '#bccedd',
          background: 'var(--brand-tint)',
          color: 'var(--brand)',
        }}
      >
        <span aria-hidden className="text-[0.9rem] leading-none">
          ⊙
        </span>
        <div>
          <div className="font-mono text-micro font-semibold uppercase">Pending RA review</div>
          <div className="text-tiny" style={{ color: 'var(--ink-2)' }}>
            Nothing leaves this desk until a reviewer releases it.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex items-center gap-2 border px-3 py-2"
      style={{
        borderColor: 'var(--valid-br)',
        background: 'var(--valid-bg)',
        color: 'var(--valid-fg)',
      }}
    >
      <span aria-hidden className="text-[0.9rem] leading-none">
        ✓
      </span>
      <div>
        <div className="font-mono text-micro font-semibold uppercase">
          Released by {releasedBy} on {releasedAt}
        </div>
        <div className="text-tiny" style={{ color: 'var(--ink-2)' }}>
          {sentAt ? `Pack despatched ${sentAt}.` : 'Cleared for despatch; not yet sent.'}
        </div>
      </div>
    </div>
  );
}
