import { notFound } from 'next/navigation';
import type { PipelineStage } from '@/lib/types';
import { PageHeader } from '@/components/Chrome';
import { PipelineTable } from '@/components/PipelineTable';
import { asOfDate, listEnquiriesWithPacks } from '@/lib/data/store';

export const dynamic = 'force-dynamic';

const VIEWS: Record<string, { stage: PipelineStage; title: string; blurb: string }> = {
  gaps: {
    stage: 'gaps_flagged',
    title: 'Gaps flagged',
    blurb:
      'Enquiries where the computed document set cannot be completed from the library as it stands. Mandatory findings block release; recommended ones are shown so the desk can decide.',
  },
  review: {
    stage: 'awaiting_review',
    title: 'Awaiting RA review',
    blurb:
      'Packs that are complete and waiting for regulatory affairs to release them. Nothing here has been sent.',
  },
  released: {
    stage: 'released',
    title: 'Released — ready to send',
    blurb:
      'Packs a named reviewer has signed off. Despatch is a separate, deliberate action recorded against the enquiry.',
  },
};

export default function PipelineViewPage({ params }: { params: { view: string } }) {
  const view = VIEWS[params.view];
  if (!view) notFound();

  const rows = listEnquiriesWithPacks(asOfDate()).filter((r) => r.pack.stage === view.stage);

  return (
    <>
      <PageHeader
        eyebrow="Pipeline"
        title={view.title}
        meta={<span className="block max-w-prose">{view.blurb}</span>}
      />
      <div className="bg-surface">
        <PipelineTable rows={rows} />
      </div>
    </>
  );
}
