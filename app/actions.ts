'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { Enquiry } from '@/lib/types';
import {
  classifyEnquiry,
  createEnquiry,
  markSent,
  releaseEnquiry,
  saveDraft,
  withdrawRelease,
} from '@/lib/data/store';
import { RELEASER } from '@/lib/data/company';

function refresh(id?: string) {
  revalidatePath('/');
  revalidatePath('/library');
  revalidatePath('/markets');
  revalidatePath('/pipeline/[view]', 'page');
  if (id) revalidatePath(`/enquiries/${id}`);
}

export async function saveDraftAction(id: string, draft: string) {
  saveDraft(id, draft);
  refresh(id);
}

/**
 * Records a release against a named reviewer. This is the only door out of the
 * desk: nothing in DOSSIER sends, and nothing is released without a person.
 */
export async function releaseAction(id: string, draft: string, note: string) {
  saveDraft(id, draft);
  releaseEnquiry(id, RELEASER.name, note.trim() || 'Pack reviewed against the market rule pack.');
  refresh(id);
}

export async function withdrawReleaseAction(id: string) {
  withdrawRelease(id);
  refresh(id);
}

export async function markSentAction(id: string) {
  markSent(id);
  refresh(id);
}

export async function classifyAction(id: string, market: string, productIds: string[]) {
  classifyEnquiry(id, market, productIds);
  refresh(id);
}

export async function createEnquiryAction(input: {
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  buyerType: Enquiry['buyerType'];
  market: string;
  productIds: string[];
  urgency: Enquiry['urgency'];
  deadline: string | null;
  assignedTo: string;
  subject: string;
  body: string;
}) {
  const enquiry = createEnquiry(input);
  refresh(enquiry.id);
  redirect(`/enquiries/${enquiry.id}`);
}
