'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  markSentAction,
  releaseAction,
  saveDraftAction,
  withdrawReleaseAction,
} from '@/app/actions';
import { ReviewSeal } from '@/components/Chrome';

interface Props {
  enquiryId: string;
  initialDraft: string;
  blockerCount: number;
  gapCount: number;
  released: { by: string; on: string; note: string } | null;
  sentAt: string | null;
  reviewerName: string;
}

export function DraftPanel({
  enquiryId,
  initialDraft,
  blockerCount,
  gapCount,
  released,
  sentAt,
  reviewerName,
}: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState(initialDraft);
  const [source, setSource] = useState<'claude' | 'template' | null>(null);
  const [note, setNote] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const locked = Boolean(sentAt);

  async function generate() {
    setDrafting(true);
    setNote('');
    try {
      const response = await fetch('/api/draft', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ enquiryId }),
      });
      const payload = (await response.json()) as {
        draft?: string;
        source?: 'claude' | 'template';
        note?: string;
        error?: string;
      };
      if (payload.draft) {
        setDraft(payload.draft);
        setSource(payload.source ?? null);
        setNote(payload.note ?? '');
        setSaved(false);
      } else {
        setNote(payload.error ?? 'The draft could not be produced.');
      }
    } catch {
      setNote('The draft service could not be reached.');
    } finally {
      setDrafting(false);
    }
  }

  return (
    <section className="bg-surface">
      <div className="panel-head">
        <span className="panel-title">Reply draft</span>
        <span className="eyebrow">
          {source === 'claude'
            ? 'Drafted by Claude from the computed findings'
            : source === 'template'
              ? 'Export-desk template writer'
              : 'Editable before release'}
        </span>
      </div>

      <div className="px-4 py-3">
        <ReviewSeal
          releasedBy={released?.by}
          releasedAt={released?.on}
          sentAt={sentAt ? sentAt : null}
        />
        {released?.note && (
          <p className="mt-2 text-tiny text-ink-2">
            <span className="font-mono text-micro uppercase text-ink-3">Reviewer note </span>
            {released.note}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-y border-rule bg-sunken px-4 py-2.5">
        <button
          type="button"
          className="btn btn-primary"
          onClick={generate}
          disabled={drafting || locked}
        >
          {drafting ? 'Drafting…' : draft ? 'Redraft reply' : 'Draft reply'}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={pending || locked || !draft}
          onClick={() =>
            startTransition(async () => {
              await saveDraftAction(enquiryId, draft);
              setSaved(true);
              router.refresh();
            })
          }
        >
          Save draft
        </button>
        {saved && <span className="text-tiny text-ink-3">Saved to the enquiry.</span>}
        {note && (
          <span className="text-tiny" style={{ color: 'var(--ink-2)' }}>
            {note}
          </span>
        )}
      </div>

      <div className="px-4 py-3">
        <label className="field-label" htmlFor="draft-body">
          Outgoing text
        </label>
        <textarea
          id="draft-body"
          className="field font-mono text-tiny leading-relaxed"
          rows={22}
          value={draft}
          readOnly={locked}
          onChange={(e) => {
            setDraft(e.target.value);
            setSaved(false);
          }}
          placeholder="Draft the reply, or edit the drafted text before it goes to review."
        />
        <p className="mt-1.5 text-tiny text-ink-3">
          The wording is drafted; the facts are not. Document names, versions and dates come from the
          computed findings above and are not the model&rsquo;s to change.
        </p>
      </div>

      {!locked && (
        <div className="border-t border-rule px-4 py-3">
          {!released ? (
            <>
              <label className="field-label" htmlFor="review-note">
                Reviewer note
              </label>
              <input
                id="review-note"
                className="field"
                placeholder="What you checked before releasing this pack"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
              />

              {blockerCount > 0 && (
                <label className="mt-3 flex items-start gap-2 border border-[var(--expired-br)] bg-[var(--expired-bg)] px-3 py-2 text-tiny">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={acknowledged}
                    onChange={(e) => setAcknowledged(e.target.checked)}
                  />
                  <span style={{ color: 'var(--expired-fg)' }}>
                    This pack has {blockerCount} mandatory{' '}
                    {blockerCount === 1 ? 'item' : 'items'} outstanding. I have read the draft and
                    confirm it states {blockerCount === 1 ? 'that gap' : 'those gaps'} to the buyer
                    rather than promising them.
                  </span>
                </label>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={pending || !draft || (blockerCount > 0 && !acknowledged)}
                  onClick={() =>
                    startTransition(async () => {
                      await releaseAction(enquiryId, draft, reviewNote);
                      router.refresh();
                    })
                  }
                >
                  Release as {reviewerName}
                </button>
                <span className="text-tiny text-ink-3">
                  {gapCount > 0
                    ? `${gapCount} finding${gapCount === 1 ? '' : 's'} on this pack. Releasing records your name against it; it still will not send itself.`
                    : 'Releasing records your name against this pack. DOSSIER never sends on its own.'}
                </span>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="btn btn-primary"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await markSentAction(enquiryId);
                    router.refresh();
                  })
                }
              >
                Mark pack as sent
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await withdrawReleaseAction(enquiryId);
                    setAcknowledged(false);
                    router.refresh();
                  })
                }
              >
                Withdraw release
              </button>
              <span className="text-tiny text-ink-3">
                Despatch is a separate action, recorded against the enquiry.
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
