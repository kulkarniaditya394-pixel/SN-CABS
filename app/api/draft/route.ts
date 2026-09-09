import { NextResponse } from 'next/server';
import { COMPANY } from '@/lib/data/company';
import { getEnquiry, packFor } from '@/lib/data/store';
import { draftSubject, packBrief, renderTemplateDraft } from '@/lib/engine/draft';

export const dynamic = 'force-dynamic';

const MODEL = 'claude-opus-5';
const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';

/**
 * Drafts the reply for one enquiry.
 *
 * The deterministic layer has already decided what is required, what is on
 * file and what is missing. Claude is given those findings as settled fact and
 * asked only to write the letter. It is explicitly forbidden from adding a
 * document, changing a date, or softening a gap — if the API is unavailable or
 * unconfigured, the built-in template writer produces the same letter from the
 * same findings.
 */

const SYSTEM_PROMPT = `You write export-desk correspondence for ${COMPANY.name}, a WHO-GMP and EU-GMP certified formulation manufacturer at ${COMPANY.site}.

You are given a set of findings that has already been computed from the company's controlled document library and the destination market's rule pack. Those findings are settled fact.

Absolute rules:
- Never state that a document is available unless the findings list it as available.
- Never invent, alter or round a date, version number, page count or document name.
- Never claim a document is compliant, sufficient, or accepted by an authority. You describe what is on file; the regulatory affairs team judges sufficiency.
- If the findings list a gap, say so plainly and early. Do not bury it, do not soften it into a promise, and do not invent a delivery date for it.
- Do not offer prices, lead times or commercial terms beyond inviting the buyer to confirm quantities and pack presentation.

House style: British English. Direct, courteous, unadorned. Short paragraphs. No exclamation marks, no marketing language, no "we are delighted". An export manager with twenty years in the trade writing to a counterpart who is busy.

Structure: a subject line beginning "Subject: ", then the letter. List enclosed documents as a plain hyphen list carrying the exact titles, versions and validity dates from the findings. Close with the sign-off block exactly as supplied.`;

interface DraftResponse {
  draft: string;
  subject: string;
  source: 'claude' | 'template';
  /** Present when the model was not used, so the desk knows why. */
  note?: string;
}

async function callClaude(brief: string, signOff: string): Promise<string> {
  const response = await fetch(ANTHROPIC_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY as string,
      'anthropic-version': ANTHROPIC_VERSION,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1600,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Write the reply to this enquiry.

COMPUTED FINDINGS — treat every line as settled fact:
${brief}

Close the letter with exactly this sign-off block:
${signOff}

Return the letter only, with no preamble and no commentary.`,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Anthropic API returned ${response.status}`);
  }

  const payload = (await response.json()) as {
    content?: { type: string; text?: string }[];
  };
  const text = (payload.content ?? [])
    .filter((block) => block.type === 'text')
    .map((block) => block.text ?? '')
    .join('')
    .trim();

  if (!text) throw new Error('Anthropic API returned no text');
  return text;
}

export async function POST(request: Request) {
  let enquiryId: string;
  try {
    const body = (await request.json()) as { enquiryId?: unknown };
    if (typeof body.enquiryId !== 'string' || !body.enquiryId) {
      return NextResponse.json({ error: 'enquiryId is required' }, { status: 400 });
    }
    enquiryId = body.enquiryId;
  } catch {
    return NextResponse.json({ error: 'Expected a JSON body' }, { status: 400 });
  }

  const enquiry = getEnquiry(enquiryId);
  if (!enquiry) {
    return NextResponse.json({ error: 'Enquiry not found' }, { status: 404 });
  }

  const pack = packFor(enquiry);
  const template = renderTemplateDraft(enquiry, pack);
  const subject = draftSubject(enquiry, pack);
  const signOff = [
    'Kind regards,',
    enquiry.assignedTo,
    'Export Desk',
    COMPANY.name,
    COMPANY.site,
    `${COMPANY.email} · ${COMPANY.phone}`,
  ].join('\n');

  if (!process.env.ANTHROPIC_API_KEY) {
    const result: DraftResponse = {
      draft: template,
      subject,
      source: 'template',
      note: 'Written by the export-desk template writer. Set ANTHROPIC_API_KEY to have Claude phrase the same findings.',
    };
    return NextResponse.json(result);
  }

  try {
    const draft = await callClaude(packBrief(enquiry, pack), signOff);
    const result: DraftResponse = { draft, subject, source: 'claude' };
    return NextResponse.json(result);
  } catch (error) {
    // A failed model call must never leave the desk without a reply to send.
    const result: DraftResponse = {
      draft: template,
      subject,
      source: 'template',
      note: `Claude was unreachable (${
        error instanceof Error ? error.message : 'unknown error'
      }); the export-desk template writer produced this draft from the same findings.`,
    };
    return NextResponse.json(result);
  }
}
