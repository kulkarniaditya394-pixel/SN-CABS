/**
 * Deterministic reply writer.
 *
 * This module turns a computed pack into a complete, sendable reply without
 * any model involvement. It is what DOSSIER uses when no Anthropic API key is
 * configured, and it is also the factual brief handed to Claude when a key is
 * present — the model rewrites the prose, never the facts.
 */

import type { ControlledDocument, Enquiry, EnquiryPack, RequirementResult } from '@/lib/types';
import { DOCUMENT_TYPE_LABEL } from '@/lib/types';
import { COMPANY, SIGNATURE_ROLE } from '@/lib/data/company';
import { PRODUCT_BY_ID, productLabel } from '@/lib/data/products';
import { formatDate } from './dates';

function listPhrase(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0]!;
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]!}`;
}

function productNames(enquiry: Enquiry): string[] {
  return enquiry.productIds
    .map((id) => PRODUCT_BY_ID.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map(productLabel);
}

function documentLine(doc: ControlledDocument): string {
  const validity = doc.expiryDate
    ? `valid to ${formatDate(doc.expiryDate)}`
    : 'current issue, controlled by version';
  return `- ${doc.title} (v${doc.version}, ${validity})`;
}

function gapLine(result: RequirementResult): string {
  const label = DOCUMENT_TYPE_LABEL[result.requirement.documentType];
  const product = result.productId ? PRODUCT_BY_ID.get(result.productId) : null;
  const subject = product ? `${label} — ${productLabel(product)}` : label;
  switch (result.outcome) {
    case 'missing':
      return `- ${subject}: not currently held for this destination.`;
    case 'expired':
      return `- ${subject}: the certificate on file expired on ${formatDate(
        result.document?.expiryDate ?? null,
      )} and is being renewed.`;
    case 'insufficient_validity':
      return `- ${subject}: enclosed, valid to ${formatDate(
        result.document?.expiryDate ?? null,
      )} (${result.daysToExpiry} days), which is short of the remaining validity this authority expects at submission; renewal is in hand.`;
    default:
      return `- ${subject}: under review.`;
  }
}

function expiringLine(result: RequirementResult): string {
  const label = DOCUMENT_TYPE_LABEL[result.requirement.documentType];
  const product = result.productId ? PRODUCT_BY_ID.get(result.productId) : null;
  const subject = product ? `${label} — ${productLabel(product)}` : label;
  return `- ${subject}: expires ${formatDate(result.document?.expiryDate ?? null)} (${
    result.daysToExpiry
  } days).`;
}

/**
 * A compact, factual brief describing exactly what the deterministic layer
 * found. Used as the prompt payload for Claude and as the basis of the
 * template reply, so both paths describe the same reality.
 */
export function packBrief(enquiry: Enquiry, pack: EnquiryPack): string {
  const lines: string[] = [];
  lines.push(`Enquiry reference: ${enquiry.reference}`);
  lines.push(`Buyer: ${enquiry.buyerName}, ${enquiry.buyerCompany} (${enquiry.buyerType})`);
  lines.push(`Destination market: ${pack.market?.country ?? 'not yet classified'}`);
  if (pack.market) {
    lines.push(`Regulator: ${pack.market.regulator} (${pack.market.regulatorAbbrev})`);
  }
  lines.push(`Products requested: ${listPhrase(productNames(enquiry)) || 'not yet identified'}`);
  lines.push(`Enquiry received: ${formatDate(enquiry.receivedAt)} (${pack.daysSinceReceived} days ago)`);
  if (enquiry.deadline) {
    lines.push(`Buyer deadline: ${formatDate(enquiry.deadline)} (${pack.daysToDeadline} days away)`);
  }
  lines.push(`Computed readiness: ${pack.readiness}`);
  lines.push(
    `Requirements: ${pack.totalRequirements} total, ${pack.satisfiedCount} satisfied, ` +
      `${pack.expiringSoon.length} expiring soon, ${pack.insufficient.length} short of the market validity window, ` +
      `${pack.expired.length} expired, ${pack.missing.length} not held.`,
  );

  lines.push('', 'Documents available to send:');
  if (pack.packDocuments.length === 0) {
    lines.push('- none');
  } else {
    for (const doc of pack.packDocuments) lines.push(documentLine(doc));
  }

  const gaps = [...pack.missing, ...pack.expired, ...pack.insufficient];
  lines.push('', 'Gaps that must be stated honestly in the reply:');
  if (gaps.length === 0) {
    lines.push('- none; the set is complete');
  } else {
    for (const gap of gaps) {
      lines.push(`${gapLine(gap)} [mandatory: ${gap.requirement.mandatory ? 'yes' : 'no'}]`);
    }
  }

  if (pack.expiringSoon.length > 0) {
    lines.push('', 'Documents included but approaching expiry:');
    for (const item of pack.expiringSoon) lines.push(expiringLine(item));
  }

  if (pack.market) {
    lines.push('', `Legalisation note for ${pack.market.country}: ${pack.market.legalisationNote}`);
  }

  return lines.join('\n');
}

/** Subject line for the outgoing reply. */
export function draftSubject(enquiry: Enquiry, pack: EnquiryPack): string {
  const market = pack.market?.country ?? 'enquiry';
  return `Re: ${enquiry.subject} — ${market} document pack [${enquiry.reference}]`;
}

/**
 * The full template reply. Complete and sendable on its own; nothing here is
 * a placeholder.
 */
export function renderTemplateDraft(enquiry: Enquiry, pack: EnquiryPack): string {
  const products = productNames(enquiry);
  const market = pack.market;
  // Split the findings the way the letter has to treat them: documents that
  // cannot be sent at all, and documents that go out but fall short of the
  // window this authority expects.
  const unavailable = [...pack.expired, ...pack.missing];
  const mandatoryGaps = unavailable.filter((g) => g.requirement.mandatory);
  const optionalGaps = unavailable.filter((g) => !g.requirement.mandatory);
  const shortWindow = pack.insufficient;

  const out: string[] = [];
  out.push(`Subject: ${draftSubject(enquiry, pack)}`);
  out.push('');
  out.push(`Dear ${enquiry.buyerName},`);
  out.push('');
  out.push(
    `Thank you for your enquiry of ${formatDate(enquiry.receivedAt)} regarding ${
      listPhrase(products) || 'our export range'
    }${market ? ` for ${market.country}` : ''}.`,
  );
  out.push('');

  if (!market || products.length === 0) {
    out.push(
      'We have received your message and our export desk is confirming the destination market and the products you need before we compile the documentation. We will come back to you with a full response shortly.',
    );
  } else if (mandatoryGaps.length === 0 && optionalGaps.length === 0 && shortWindow.length === 0) {
    out.push(
      `We manufacture at our WHO-GMP and EU-GMP approved facility at Ankleshwar, Gujarat. The complete document set that ${market.regulatorAbbrev} normally expects for this product is current and attached to this reply.`,
    );
  } else if (pack.packDocuments.length > 0) {
    out.push(
      `We manufacture at our WHO-GMP and EU-GMP approved facility at Ankleshwar, Gujarat. Most of the document set that ${market.regulatorAbbrev} normally expects is current and attached below. Where an item is missing, out of date, or carries less validity than ${market.regulatorAbbrev} expects at submission, we have said so plainly rather than leave you to discover it at filing.`,
    );
  } else {
    out.push(
      `We manufacture at our WHO-GMP and EU-GMP approved facility at Ankleshwar, Gujarat. Before we send documentation for ${market.country}, there are items in the set that we need to put in order; these are listed below.`,
    );
  }

  if (pack.packDocuments.length > 0) {
    out.push('');
    out.push(
      `Enclosed (${pack.packDocuments.length} ${
        pack.packDocuments.length === 1 ? 'document' : 'documents'
      }, ${pack.totalPages} pages):`,
    );
    for (const doc of pack.packDocuments) out.push(documentLine(doc));
  }

  if (mandatoryGaps.length > 0) {
    out.push('');
    out.push(
      mandatoryGaps.length === 1
        ? 'One item required for this market is not available in a sendable form today:'
        : `${mandatoryGaps.length} items required for this market are not available in a sendable form today:`,
    );
    for (const gap of mandatoryGaps) out.push(gapLine(gap));
    out.push('');
    out.push(
      'Our regulatory affairs team is already working on these. We would rather tell you this now than send you a pack that will not clear review; we will confirm the expected date for each item separately.',
    );
  }

  if (shortWindow.length > 0) {
    out.push('');
    out.push(
      shortWindow.length === 1
        ? `The following document is enclosed but carries less remaining validity than ${market?.regulatorAbbrev ?? 'this authority'} normally expects at submission:`
        : `The following documents are enclosed but carry less remaining validity than ${market?.regulatorAbbrev ?? 'this authority'} normally expects at submission:`,
    );
    for (const gap of shortWindow) out.push(gapLine(gap));
    out.push('');
    out.push(
      'We are flagging this so your submission is not held up on a validity point after filing. Tell us your intended filing date and we will confirm whether a reissued certificate should be sent instead.',
    );
  }

  if (optionalGaps.length > 0) {
    out.push('');
    out.push(
      'The following items are sometimes requested for this market but are not part of the core set; we can raise them if your file needs them:',
    );
    for (const gap of optionalGaps) out.push(gapLine(gap));
  }

  if (pack.expiringSoon.length > 0) {
    out.push('');
    out.push(
      'Please note the following documents are current but approaching renewal. If your submission timeline runs past these dates we will issue replacements before despatch:',
    );
    for (const item of pack.expiringSoon) out.push(expiringLine(item));
  }

  if (market) {
    out.push('');
    out.push(`Legalisation: ${market.legalisationNote}`);
  }

  if (enquiry.deadline && pack.daysToDeadline !== null) {
    out.push('');
    out.push(
      pack.daysToDeadline >= 0
        ? `We have noted your closing date of ${formatDate(enquiry.deadline)} and will work to it.`
        : `We note your stated closing date of ${formatDate(enquiry.deadline)} has passed; please confirm whether the requirement is still live.`,
    );
  }

  out.push('');
  out.push(
    'If you would like pricing, please confirm your indicative annual quantities and preferred pack presentation and we will send a CIF offer against them.',
  );
  out.push('');
  out.push('Kind regards,');
  out.push(enquiry.assignedTo);
  out.push(SIGNATURE_ROLE);
  out.push(COMPANY.name);
  out.push(COMPANY.site);
  out.push(`${COMPANY.email} · ${COMPANY.phone}`);

  return out.join('\n');
}

/** One-paragraph plain-language summary of where the enquiry stands. */
export function renderTemplateSummary(enquiry: Enquiry, pack: EnquiryPack): string {
  if (!pack.market || pack.products.length === 0) {
    return `${enquiry.buyerCompany} wrote in ${pack.daysSinceReceived} day${
      pack.daysSinceReceived === 1 ? '' : 's'
    } ago. The destination market and the products being asked for have not been set yet, so no document set has been computed.`;
  }
  const products = listPhrase(productNames(enquiry));
  const head = `${enquiry.buyerCompany} (${enquiry.buyerType.toLowerCase()}, ${pack.market.country}) asked about ${products} ${pack.daysSinceReceived} day${
    pack.daysSinceReceived === 1 ? '' : 's'
  } ago.`;

  const counts: string[] = [];
  if (pack.missing.length) counts.push(`${pack.missing.length} not held`);
  if (pack.expired.length) counts.push(`${pack.expired.length} expired`);
  if (pack.insufficient.length)
    counts.push(`${pack.insufficient.length} short of the ${pack.market.regulatorAbbrev} validity window`);
  if (pack.expiringSoon.length) counts.push(`${pack.expiringSoon.length} expiring within 60 days`);

  const body =
    counts.length === 0
      ? `All ${pack.totalRequirements} documents ${pack.market.regulatorAbbrev} normally expects are on file and current.`
      : `Of the ${pack.totalRequirements} documents ${pack.market.regulatorAbbrev} normally expects, ${pack.satisfiedCount} are clean and ${listPhrase(counts)}.`;

  const tail =
    pack.blockers.length > 0
      ? ` The pack cannot be released until the ${pack.blockers.length} mandatory item${
          pack.blockers.length === 1 ? '' : 's'
        } listed below ${pack.blockers.length === 1 ? 'is' : 'are'} resolved.`
      : ' The pack is assembled and waiting on regulatory affairs to release it.';

  return `${head} ${body}${pack.stage === 'sent' ? ' The pack has been sent.' : tail}`;
}
