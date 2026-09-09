import { PageHeader } from '@/components/Chrome';
import { NewEnquiryForm } from '@/components/NewEnquiryForm';
import { asOfDate, listDocuments } from '@/lib/data/store';

export const dynamic = 'force-dynamic';

export default function NewEnquiryPage() {
  // The form computes its preview from the library the server actually holds,
  // on the server's working date, so what the desk sees while typing is what
  // the enquiry will hold once it is logged.
  return (
    <>
      <PageHeader
        eyebrow="Export desk"
        title="Log a new enquiry"
        meta={
          <span className="block max-w-prose">
            Record what the buyer asked for. The destination market&rsquo;s rule pack is applied and
            the document set is computed against the controlled library as you fill the form in — no
            waiting, and nothing left to look up by hand afterwards.
          </span>
        }
      />
      <NewEnquiryForm library={listDocuments()} asOf={asOfDate()} />
    </>
  );
}
