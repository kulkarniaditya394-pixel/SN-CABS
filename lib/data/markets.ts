import type { ConfirmationStatus, Market, MarketDocumentRequirement } from '@/lib/types';

const TYPICAL: ConfirmationStatus = 'typical — confirm with RA before first use';
const CONFIRMED: ConfirmationStatus = 'confirmed by RA';

interface RuleSpec {
  type: MarketDocumentRequirement['documentType'];
  mandatory?: boolean;
  minValidityDays?: number;
  status?: ConfirmationStatus;
  note: string;
}

function rules(specs: RuleSpec[]): MarketDocumentRequirement[] {
  return specs.map((spec) => ({
    documentType: spec.type,
    mandatory: spec.mandatory ?? true,
    minValidityDays: spec.minValidityDays ?? 0,
    confirmationStatus: spec.status ?? TYPICAL,
    note: spec.note,
  }));
}

/**
 * Market rule packs.
 *
 * Each entry records the document set the export desk has been asked for in
 * previous correspondence with that authority, together with the remaining
 * validity the authority expects to see on the day the pack is despatched.
 * Rule packs are reference data, not law: regulatory affairs signs off on a
 * set before it is used for a market for the first time, and the confirmation
 * status of each line is carried through to the enquiry screen.
 */
export const MARKETS: Market[] = [
  {
    code: 'KE',
    country: 'Kenya',
    region: 'East Africa',
    regulator: 'Pharmacy and Poisons Board',
    regulatorAbbrev: 'PPB',
    channelNote:
      'Distributor enquiries usually arrive with a PPB retention-fee schedule attached; tender agents quote a KEMSA or MEDS reference.',
    legalisationNote:
      'CoPP and Free Sale Certificate to be apostilled; PPB accepts scanned copies for the enquiry stage.',
    requiredDocumentSet: rules([
      {
        type: 'GMP_CERTIFICATE',
        minValidityDays: 180,
        status: CONFIRMED,
        note: 'WHO-GMP certificate for the manufacturing site, with at least six months to run at submission.',
      },
      {
        type: 'COPP',
        minValidityDays: 180,
        status: CONFIRMED,
        note: 'CoPP in WHO format naming Kenya as the importing country.',
      },
      {
        type: 'FREE_SALE_CERT',
        minValidityDays: 90,
        note: 'Free sale in the country of origin, issued by the State FDA.',
      },
      {
        type: 'COA',
        minValidityDays: 60,
        status: CONFIRMED,
        note: 'CoA for a representative commercial batch.',
      },
      {
        type: 'STABILITY_SUMMARY',
        note: 'Zone IVb accelerated and long-term data summary.',
      },
      {
        type: 'SPEC_SHEET',
        note: 'Finished product specification with test methods.',
      },
      {
        type: 'ARTWORK',
        mandatory: false,
        note: 'PPB reviews labelling at dossier stage; useful to include early but not required to reply.',
      },
    ]),
  },
  {
    code: 'NG',
    country: 'Nigeria',
    region: 'West Africa',
    regulator: 'National Agency for Food and Drug Administration and Control',
    regulatorAbbrev: 'NAFDAC',
    channelNote:
      'High enquiry volume from Lagos and Onitsha distributors; most ask for a full document set before discussing price.',
    legalisationNote:
      'CoPP and GMP certificate require legalisation at the Nigerian High Commission before dossier submission.',
    requiredDocumentSet: rules([
      {
        type: 'GMP_CERTIFICATE',
        minValidityDays: 365,
        status: CONFIRMED,
        note: 'NAFDAC expects a full year of remaining GMP validity at the time of filing.',
      },
      {
        type: 'COPP',
        minValidityDays: 365,
        status: CONFIRMED,
        note: 'CoPP naming Nigeria, issued within the last two years.',
      },
      {
        type: 'FREE_SALE_CERT',
        minValidityDays: 180,
        note: 'Free sale certificate, legalised.',
      },
      {
        type: 'COA',
        minValidityDays: 90,
        note: 'CoA for three consecutive commercial batches where available.',
      },
      {
        type: 'STABILITY_SUMMARY',
        status: CONFIRMED,
        note: 'Zone IVb data mandatory; NAFDAC rejects Zone II submissions.',
      },
      {
        type: 'SPEC_SHEET',
        note: 'Specification and analytical methods for the finished product.',
      },
      {
        type: 'ARTWORK',
        note: 'Artwork bearing the NAFDAC registration placeholder and the local agent details.',
      },
      {
        type: 'MSDS',
        mandatory: false,
        note: 'Requested by some clearing agents for shipping documentation.',
      },
    ]),
  },
  {
    code: 'TZ',
    country: 'Tanzania',
    region: 'East Africa',
    regulator: 'Tanzania Medicines and Medical Devices Authority',
    regulatorAbbrev: 'TMDA',
    channelNote:
      'Enquiries split between private distributors and MSD tender agents; MSD lots move on short deadlines.',
    legalisationNote: 'TMDA accepts notarised copies at enquiry stage; apostille required at filing.',
    requiredDocumentSet: rules([
      {
        type: 'GMP_CERTIFICATE',
        minValidityDays: 180,
        status: CONFIRMED,
        note: 'Site GMP certificate, six months minimum remaining validity.',
      },
      {
        type: 'COPP',
        minValidityDays: 180,
        note: 'CoPP naming Tanzania; TMDA also accepts an EAC-format certificate.',
      },
      {
        type: 'COA',
        minValidityDays: 60,
        note: 'Batch CoA with full assay and dissolution results.',
      },
      {
        type: 'STABILITY_SUMMARY',
        note: 'Long-term Zone IVb data covering the claimed shelf life.',
      },
      {
        type: 'SPEC_SHEET',
        note: 'Finished product specification.',
      },
      {
        type: 'FREE_SALE_CERT',
        mandatory: false,
        minValidityDays: 90,
        note: 'Requested where the CoPP is issued in a non-WHO format.',
      },
    ]),
  },
  {
    code: 'VN',
    country: 'Vietnam',
    region: 'Southeast Asia',
    regulator: 'Drug Administration of Vietnam',
    regulatorAbbrev: 'DAV',
    channelNote:
      'Importer enquiries almost always name a specific hospital tender lot and a closing date.',
    legalisationNote:
      'CoPP must be consularised at the Vietnamese Embassy in New Delhi; allow ten working days.',
    requiredDocumentSet: rules([
      {
        type: 'GMP_CERTIFICATE',
        minValidityDays: 365,
        status: CONFIRMED,
        note: 'DAV expects at least twelve months of remaining GMP validity; EU-GMP evidence strengthens the file.',
      },
      {
        type: 'COPP',
        minValidityDays: 270,
        status: CONFIRMED,
        note: 'CoPP in WHO format, consularised, naming Vietnam.',
      },
      {
        type: 'COA',
        minValidityDays: 90,
        note: 'CoA in English with the manufacturing and expiry dates of the batch.',
      },
      {
        type: 'STABILITY_SUMMARY',
        status: CONFIRMED,
        note: 'Zone IVb data required for all oral solids and liquids.',
      },
      {
        type: 'SPEC_SHEET',
        note: 'Specification and validated analytical methods.',
      },
      {
        type: 'ARTWORK',
        mandatory: false,
        note: 'Vietnamese-language mock-up needed before registration, not at enquiry stage.',
      },
    ]),
  },
  {
    code: 'PH',
    country: 'Philippines',
    region: 'Southeast Asia',
    regulator: 'Food and Drug Administration Philippines',
    regulatorAbbrev: 'FDA PH',
    channelNote:
      'Distributors and DOH tender agents; ASEAN CTD format expected from the first exchange.',
    legalisationNote: 'Apostille accepted; the Philippines joined the Apostille Convention in 2019.',
    requiredDocumentSet: rules([
      {
        type: 'GMP_CERTIFICATE',
        minValidityDays: 180,
        status: CONFIRMED,
        note: 'Site GMP certificate valid through the expected review period.',
      },
      {
        type: 'COPP',
        minValidityDays: 180,
        note: 'CoPP naming the Philippines; FDA PH accepts a WHO-format certificate.',
      },
      {
        type: 'COA',
        minValidityDays: 60,
        note: 'CoA for the batch offered against the enquiry.',
      },
      {
        type: 'STABILITY_SUMMARY',
        note: 'ASEAN stability guideline, Zone IVb, real-time data.',
      },
      {
        type: 'SPEC_SHEET',
        note: 'Finished product specification in ASEAN CTD Module 3 format.',
      },
      {
        type: 'FREE_SALE_CERT',
        mandatory: false,
        minValidityDays: 90,
        note: 'Requested when the product is not yet registered in the country of origin.',
      },
    ]),
  },
  {
    code: 'UZ',
    country: 'Uzbekistan',
    region: 'Central Asia & CIS',
    regulator: 'Pharmaceutical Agency, Ministry of Health',
    regulatorAbbrev: 'Pharm Agency',
    channelNote:
      'Tashkent importers work through appointed local agents; Russian-language correspondence is common.',
    legalisationNote:
      'Documents require legalisation and a certified Russian translation before submission.',
    requiredDocumentSet: rules([
      {
        type: 'GMP_CERTIFICATE',
        minValidityDays: 270,
        note: 'Site GMP certificate; a WHO-format certificate is accepted alongside the Indian licence.',
      },
      {
        type: 'COPP',
        minValidityDays: 270,
        note: 'CoPP naming Uzbekistan, legalised and translated.',
      },
      {
        type: 'FREE_SALE_CERT',
        minValidityDays: 180,
        note: 'Free sale certificate, legalised.',
      },
      {
        type: 'COA',
        minValidityDays: 90,
        note: 'CoA with the analytical methods appended.',
      },
      {
        type: 'STABILITY_SUMMARY',
        note: 'Zone IVa or IVb data acceptable; storage statement must match the label.',
      },
      {
        type: 'SPEC_SHEET',
        note: 'Finished product specification.',
      },
    ]),
  },
  {
    code: 'KZ',
    country: 'Kazakhstan',
    region: 'Central Asia & CIS',
    regulator: 'National Center for Expertise of Medicines and Medical Devices',
    regulatorAbbrev: 'NCELS',
    channelNote:
      'SK-Pharmacy single-distributor tenders dominate; enquiries carry hard lot deadlines.',
    legalisationNote:
      'EAEU dossier format; GMP evidence assessed against EAEU rules, so the EU-GMP certificate carries weight.',
    requiredDocumentSet: rules([
      {
        type: 'GMP_CERTIFICATE',
        minValidityDays: 365,
        status: CONFIRMED,
        note: 'NCELS expects twelve months of remaining GMP validity for a first submission.',
      },
      {
        type: 'COPP',
        minValidityDays: 365,
        note: 'CoPP naming Kazakhstan, legalised, with a certified Russian translation.',
      },
      {
        type: 'FREE_SALE_CERT',
        minValidityDays: 180,
        note: 'Free sale certificate from the country of origin.',
      },
      {
        type: 'COA',
        minValidityDays: 90,
        note: 'CoA for a commercial-scale batch.',
      },
      {
        type: 'STABILITY_SUMMARY',
        status: CONFIRMED,
        note: 'Zone II and Zone IVb data both requested for EAEU filings.',
      },
      {
        type: 'SPEC_SHEET',
        note: 'Specification with EAEU-compliant storage statement.',
      },
      {
        type: 'ARTWORK',
        mandatory: false,
        note: 'Russian and Kazakh labelling mock-ups required at registration.',
      },
    ]),
  },
  {
    code: 'PE',
    country: 'Peru',
    region: 'Latin America',
    regulator: 'Dirección General de Medicamentos, Insumos y Drogas',
    regulatorAbbrev: 'DIGEMID',
    channelNote:
      'Lima importers and CENARES tender agents; Spanish-language documentation expected at filing.',
    legalisationNote:
      'Consularisation at the Peruvian Consulate plus a sworn Spanish translation for the CoPP.',
    requiredDocumentSet: rules([
      {
        type: 'GMP_CERTIFICATE',
        minValidityDays: 365,
        note: 'DIGEMID assesses GMP through the CoPP and the site certificate together.',
      },
      {
        type: 'COPP',
        minValidityDays: 365,
        status: CONFIRMED,
        note: 'CoPP naming Peru, consularised, no older than two years.',
      },
      {
        type: 'FREE_SALE_CERT',
        minValidityDays: 180,
        note: 'Certificate of free sale, consularised.',
      },
      {
        type: 'COA',
        minValidityDays: 90,
        note: 'CoA in Spanish or with a certified translation.',
      },
      {
        type: 'STABILITY_SUMMARY',
        note: 'Zone IVb data covering the claimed shelf life.',
      },
      {
        type: 'SPEC_SHEET',
        note: 'Finished product specification.',
      },
    ]),
  },
  {
    code: 'GT',
    country: 'Guatemala',
    region: 'Latin America',
    regulator: 'Departamento de Regulación y Control de Productos Farmacéuticos',
    regulatorAbbrev: 'DRCPF',
    channelNote:
      'Regional distributors covering the Central American corridor; smaller order sizes, faster decisions.',
    legalisationNote: 'Apostille accepted; Spanish translation required for the CoPP and the label.',
    requiredDocumentSet: rules([
      {
        type: 'GMP_CERTIFICATE',
        minValidityDays: 180,
        note: 'Site GMP certificate, apostilled.',
      },
      {
        type: 'COPP',
        minValidityDays: 180,
        note: 'CoPP naming Guatemala; a regional CoPP is sometimes accepted for the corridor.',
      },
      {
        type: 'FREE_SALE_CERT',
        minValidityDays: 90,
        note: 'Free sale certificate, apostilled.',
      },
      {
        type: 'COA',
        minValidityDays: 60,
        note: 'Batch CoA.',
      },
      {
        type: 'SPEC_SHEET',
        note: 'Finished product specification.',
      },
      {
        type: 'STABILITY_SUMMARY',
        mandatory: false,
        note: 'Requested for liquids and injectables; not routinely asked for oral solids.',
      },
    ]),
  },
  {
    code: 'MM',
    country: 'Myanmar',
    region: 'Southeast Asia',
    regulator: 'Food and Drug Administration Myanmar',
    regulatorAbbrev: 'FDA MM',
    channelNote:
      'Yangon importers; enquiry volume is steady but registration timelines are long.',
    legalisationNote: 'CoPP requires embassy legalisation; notarised copies accepted at enquiry stage.',
    requiredDocumentSet: rules([
      {
        type: 'GMP_CERTIFICATE',
        minValidityDays: 180,
        note: 'Site GMP certificate.',
      },
      {
        type: 'COPP',
        minValidityDays: 180,
        note: 'CoPP naming Myanmar in WHO format.',
      },
      {
        type: 'COA',
        minValidityDays: 60,
        note: 'CoA for the offered batch.',
      },
      {
        type: 'SPEC_SHEET',
        note: 'Finished product specification.',
      },
      {
        type: 'STABILITY_SUMMARY',
        mandatory: false,
        note: 'Requested at registration rather than at enquiry.',
      },
      {
        type: 'FREE_SALE_CERT',
        mandatory: false,
        minValidityDays: 90,
        note: 'Occasionally requested in place of the CoPP for repeat products.',
      },
    ]),
  },
  {
    code: 'LK',
    country: 'Sri Lanka',
    region: 'South Asia',
    regulator: 'National Medicines Regulatory Authority',
    regulatorAbbrev: 'NMRA',
    channelNote:
      'SPC tender agents and private importers; short shipping lead time keeps enquiry-to-order cycles tight.',
    legalisationNote: 'NMRA accepts documents attested by the Sri Lankan High Commission in Chennai.',
    requiredDocumentSet: rules([
      {
        type: 'GMP_CERTIFICATE',
        minValidityDays: 90,
        status: CONFIRMED,
        note: 'Site GMP certificate valid at the date of submission.',
      },
      {
        type: 'COPP',
        minValidityDays: 90,
        status: CONFIRMED,
        note: 'CoPP naming Sri Lanka.',
      },
      {
        type: 'COA',
        minValidityDays: 30,
        note: 'CoA for the batch offered.',
      },
      {
        type: 'SPEC_SHEET',
        note: 'Finished product specification.',
      },
      {
        type: 'STABILITY_SUMMARY',
        note: 'Zone IVb accelerated and long-term data.',
      },
    ]),
  },
];

export const MARKET_BY_CODE = new Map(MARKETS.map((m) => [m.code, m]));

export function marketName(code: string | null): string {
  if (!code) return 'Unclassified';
  return MARKET_BY_CODE.get(code)?.country ?? code;
}
