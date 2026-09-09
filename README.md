# DOSSIER

Enquiry response and controlled document assembly for **Kalyx Pharma Exports Pvt. Ltd.**,
Plot 214/A, GIDC Ankleshwar, Gujarat.

A foreign buyer asks for a product list and a registration file. Somebody on the export
desk goes hunting through shared drives for the current CoPP, checks whether the GMP
certificate still has enough time on it, and puts a reply together. That takes days, and
the order goes to whoever answered first.

DOSSIER does the hunting and the checking in code, and hands the desk a reply to review.

## Running it

```bash
npm install
npm run dev
```

The desk opens at <http://localhost:3000> with the live library and pipeline already
loaded.

```bash
npm test          # 200 unit tests on the deterministic layer
npm run type-check
npm run verify    # both
```

## Where the line sits

The separation between computed fact and drafted prose is the whole design, and it is
enforced by the file layout.

**Deterministic — `lib/engine/`.** Which documents a market requires, which of them exist,
which have lapsed, how many days of validity remain, whether a pack can be released.
Plain TypeScript, pure functions, no network, no model. `pack.ts` is the rule engine;
`dates.ts` does every calendar calculation at UTC midnight so a certificate expires on the
same day for everyone looking at it.

**Narration — `app/api/draft/route.ts`.** Claude receives the findings the engine has
already computed, as settled fact, and writes the letter. It is instructed never to add a
document, alter a date, or soften a gap. Set `ANTHROPIC_API_KEY` to enable it; without a
key the built-in template writer in `lib/engine/draft.ts` produces the same letter from
the same findings, and every screen stays fully usable.

**Nothing sends itself.** Every enquiry carries a review state — *Pending RA review* or
*Released by [name] on [date]* — and despatch is a separate recorded action. Where a pack
has mandatory gaps, release is gated behind an explicit acknowledgement that the draft
states those gaps to the buyer rather than promising them.

## The rule engine

A market rule pack maps a destination to the document types that authority has asked for
before, each with the remaining validity it expects on the day the pack is despatched.
Requirements resolve to one of five findings:

| Finding | Meaning |
| --- | --- |
| `satisfied` | Current document on file with room to spare |
| `expiring_soon` | On file and sendable, inside the 60- or 30-day window |
| `insufficient_validity` | Valid, but short of what this market expects at submission |
| `expired` | Lapsed; kept out of the despatch list |
| `missing` | Nothing on file for this product and destination |

Those roll up to a pack verdict — `ready`, `attention`, `gaps`, `blocked` — where only an
unmet **mandatory** requirement blocks. The same certificate can satisfy Kenya's 90-day
window and fail Kazakhstan's 180-day one; that is a first-class case, not an edge case.

Where a document exists in several issues, only the latest version counts, even when a
superseded issue happens to run longer.

## Data

`lib/data/` holds the seeded portfolio, market rule packs, controlled library and
pipeline. It is a typed in-memory layer behind a small set of read and write functions —
the rule engine takes plain objects and knows nothing about where they came from, so
moving to a real database is a change to `store.ts` alone.

Library dates are seeded relative to the day the process starts, so "expires in three
weeks" is genuinely three weeks out whenever the desk is opened. Every engine function
takes the reference date as an argument, so the tests pin their own.

## Tests

```
tests/unit/dates.test.ts             calendar arithmetic, timezone safety
tests/unit/document-status.test.ts   expiry windows, version ordering, scoping
tests/unit/requirements.test.ts      requirement resolution and gap detection
tests/unit/readiness.test.ts         pack verdicts and pipeline stages
tests/unit/scenarios.test.ts         21 end-to-end enquiry scenarios
tests/unit/draft.test.ts             the reply stays honest about gaps
```
