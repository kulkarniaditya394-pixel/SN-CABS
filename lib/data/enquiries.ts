import type { Enquiry } from '@/lib/types';
import { seedDate } from './clock';

interface EnquirySpec {
  id: string;
  ref: string;
  received: number;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  buyerType: Enquiry['buyerType'];
  market: string | null;
  products: string[];
  urgency: Enquiry['urgency'];
  deadline: number | null;
  assignedTo: string;
  classified: number | null;
  released: { by: string; on: number; note: string } | null;
  sent: number | null;
  subject: string;
  body: string;
}

const SPECS: EnquirySpec[] = [
  /* ---------------- Unclassified: landed, not yet worked ------------- */
  {
    id: 'e-1041',
    ref: 'KPE/ENQ/0041',
    received: 0,
    buyerName: 'Wanjiru Njenga',
    buyerCompany: 'Tegemeo Medical Supplies Ltd',
    buyerEmail: 'w.njenga@tegemeomedical.co.ke',
    buyerType: 'Distributor',
    market: null,
    products: [],
    urgency: 'Routine',
    deadline: null,
    assignedTo: 'Faisal Merchant',
    classified: null,
    released: null,
    sent: null,
    subject: 'Enquiry — antibiotics range for Kenya',
    body: `Dear Sir/Madam,

We are a Nairobi-based importer supplying private hospitals and retail chains across Kenya. We would like to understand your range of oral antibiotics and the registration documents you can provide.

Please share your product list with dosage forms and pack sizes, and confirm which documents you hold for the Kenyan market.

Regards,
Wanjiru Njenga
Tegemeo Medical Supplies Ltd, Nairobi`,
  },
  {
    id: 'e-1040',
    ref: 'KPE/ENQ/0040',
    received: -1,
    buyerName: 'Lê Thị Hồng',
    buyerCompany: 'Hanoi Medipharm Trading JSC',
    buyerEmail: 'hong.le@hanoimedipharm.vn',
    buyerType: 'Direct / hospital group',
    market: null,
    products: [],
    urgency: 'Priority',
    deadline: null,
    assignedTo: 'Nandini Rao',
    classified: null,
    released: null,
    sent: null,
    subject: 'Request for cooperation — injectable cephalosporins',
    body: `Hello,

Our company supplies provincial hospitals in northern Vietnam. We are evaluating new suppliers of injectable cephalosporins for the coming procurement cycle.

Could you advise which of your sterile injectable products already hold a CoPP naming Vietnam, and send the associated documentation?

Best regards,
Le Thi Hong
Hanoi Medipharm Trading JSC`,
  },
  {
    id: 'e-1039',
    ref: 'KPE/ENQ/0039',
    received: -2,
    buyerName: 'Aigerim Sultanova',
    buyerCompany: 'Altyn Med Astana LLP',
    buyerEmail: 'a.sultanova@altynmed.kz',
    buyerType: 'Tender agent',
    market: null,
    products: [],
    urgency: 'Tender deadline',
    deadline: 21,
    assignedTo: 'Pranav Shetty',
    classified: null,
    released: null,
    sent: null,
    subject: 'SK-Pharmacy lot 2214 — prequalification documents',
    body: `Good afternoon,

We are preparing a submission against SK-Pharmacy lot 2214 covering oral antidiabetics and analgesics. The lot closes in three weeks.

Please confirm whether you can supply, and send GMP evidence and CoPP for the Republic of Kazakhstan.

Regards,
Aigerim Sultanova
Altyn Med Astana LLP, Astana`,
  },

  /* ---------------- Classified, pack assembled, clean ---------------- */
  {
    id: 'e-1038',
    ref: 'KPE/ENQ/0038',
    received: -2,
    buyerName: 'Salma Mbwana',
    buyerCompany: 'Bahari Medical Supplies Ltd',
    buyerEmail: 's.mbwana@baharimedical.co.tz',
    buyerType: 'Distributor',
    market: 'TZ',
    products: ['p-paracetamol-500'],
    urgency: 'Routine',
    deadline: null,
    assignedTo: 'Faisal Merchant',
    classified: -1,
    released: null,
    sent: null,
    subject: 'Paracetamol 500 mg — 2 million tablets, Dar es Salaam',
    body: `Dear Export Desk,

We wish to place a trial order of Paracetamol 500 mg tablets, quantity 2,000,000, blister packed 10 x 10.

Kindly send your CIF Dar es Salaam offer together with the TMDA documentation set.

Thank you,
Salma Mbwana
Bahari Medical Supplies Ltd`,
  },
  {
    id: 'e-1037',
    ref: 'KPE/ENQ/0037',
    received: -3,
    buyerName: 'Maricel Bautista',
    buyerCompany: 'Pacific Rim Healthcare Inc',
    buyerEmail: 'm.bautista@pacificrimhealth.ph',
    buyerType: 'Distributor',
    market: 'PH',
    products: ['p-paracetamol-500', 'p-cefixime-200'],
    urgency: 'Priority',
    deadline: 14,
    assignedTo: 'Nandini Rao',
    classified: -2,
    released: null,
    sent: null,
    subject: 'Documentation request — Paracetamol and Cefixime',
    body: `Dear Sir,

Further to our call, please send the ASEAN CTD Module 3 documentation for Paracetamol 500 mg tablets and Cefixime 200 mg capsules.

Our regulatory consultant needs the pack by the end of the month to open the FDA application.

Sincerely,
Maricel Bautista
Pacific Rim Healthcare Inc, Manila`,
  },
  {
    id: 'e-1036',
    ref: 'KPE/ENQ/0036',
    received: -3,
    buyerName: 'Dilan Perera',
    buyerCompany: 'Serendib Pharma Imports (Pvt) Ltd',
    buyerEmail: 'dilan@serendibpharma.lk',
    buyerType: 'Distributor',
    market: 'LK',
    products: ['p-domperidone-susp', 'p-paracetamol-500'],
    urgency: 'Routine',
    deadline: null,
    assignedTo: 'Nandini Rao',
    classified: -2,
    released: null,
    sent: null,
    subject: 'Paediatric suspensions — NMRA file',
    body: `Hello,

We are compiling an NMRA submission for paediatric suspensions and would like to include your Domperidone 1 mg/mL suspension alongside Paracetamol tablets.

Please share the current document set.

Regards,
Dilan Perera
Serendib Pharma Imports (Pvt) Ltd, Colombo`,
  },
  {
    id: 'e-1035',
    ref: 'KPE/ENQ/0035',
    received: -4,
    buyerName: 'Nurlan Abenov',
    buyerCompany: 'Karagandy Pharm Trade LLP',
    buyerEmail: 'n.abenov@kpharmtrade.kz',
    buyerType: 'Tender agent',
    market: 'KZ',
    products: ['p-paracetamol-500'],
    urgency: 'Tender deadline',
    deadline: 18,
    assignedTo: 'Pranav Shetty',
    classified: -3,
    released: null,
    sent: null,
    subject: 'Analgesics lot — document pack for NCELS review',
    body: `Good day,

We require the full manufacturing and registration document pack for Paracetamol 500 mg tablets for an NCELS-reviewed lot.

Documents must carry at least twelve months validity at the date of submission.

Regards,
Nurlan Abenov
Karagandy Pharm Trade LLP`,
  },

  /* ---------------- Classified, gaps flagged ------------------------- */
  {
    id: 'e-1034',
    ref: 'KPE/ENQ/0034',
    received: -4,
    buyerName: 'Josphat Kimani',
    buyerCompany: 'Rift Valley Pharmaceuticals Ltd',
    buyerEmail: 'j.kimani@riftvalleypharma.co.ke',
    buyerType: 'Distributor',
    market: 'KE',
    products: ['p-cefixime-200'],
    urgency: 'Routine',
    deadline: null,
    assignedTo: 'Faisal Merchant',
    classified: -3,
    released: null,
    sent: null,
    subject: 'Cefixime 200 mg — PPB retention documents',
    body: `Dear Export Desk,

We hold an existing PPB registration for a competing brand and wish to add a second source. Please send the CoPP, CoA and stability data for Cefixime 200 mg capsules, plus artwork if you have it approved.

Regards,
Josphat Kimani
Rift Valley Pharmaceuticals Ltd, Nairobi`,
  },
  {
    id: 'e-1033',
    ref: 'KPE/ENQ/0033',
    received: -5,
    buyerName: 'Trần Minh Quân',
    buyerCompany: 'Nam Viet Pharma Import JSC',
    buyerEmail: 'quan.tran@namvietpharma.vn',
    buyerType: 'Direct / hospital group',
    market: 'VN',
    products: ['p-ceftriaxone-1g'],
    urgency: 'Priority',
    deadline: 25,
    assignedTo: 'Nandini Rao',
    classified: -4,
    released: null,
    sent: null,
    subject: 'Ceftriaxone 1 g — hospital tender documentation',
    body: `Dear Sir/Madam,

We are bidding for a provincial hospital contract for Ceftriaxone 1 g injection and need your registration documents, including the Vietnamese labelling mock-up if approved.

Best regards,
Tran Minh Quan
Nam Viet Pharma Import JSC, Ho Chi Minh City`,
  },

  /* ---------------- Classified, blocked on mandatory gaps ------------ */
  {
    id: 'e-1032',
    ref: 'KPE/ENQ/0032',
    received: -5,
    buyerName: 'Emeka Osita',
    buyerCompany: 'Sapele Health Distributors Ltd',
    buyerEmail: 'emeka.osita@sapelehealth.ng',
    buyerType: 'Distributor',
    market: 'NG',
    products: ['p-azithromycin-500', 'p-amoxicillin-500'],
    urgency: 'Priority',
    deadline: 20,
    assignedTo: 'Faisal Merchant',
    classified: -4,
    released: null,
    sent: null,
    subject: 'Antibiotics — NAFDAC dossier documents required',
    body: `Dear Sir,

We wish to register Azithromycin 500 mg tablets and Amoxicillin 500 mg capsules with NAFDAC under our own agency.

Please send the complete document set including artwork bearing our company details as local agent.

Regards,
Emeka Osita
Sapele Health Distributors Ltd, Lagos`,
  },
  {
    id: 'e-1031',
    ref: 'KPE/ENQ/0031',
    received: -6,
    buyerName: 'Dilshod Rakhimov',
    buyerCompany: 'Turon Med Import LLC',
    buyerEmail: 'd.rakhimov@turonmed.uz',
    buyerType: 'Distributor',
    market: 'UZ',
    products: ['p-azithromycin-500'],
    urgency: 'Routine',
    deadline: null,
    assignedTo: 'Pranav Shetty',
    classified: -5,
    released: null,
    sent: null,
    subject: 'Azithromycin 500 mg — renewal of import file',
    body: `Hello,

Our import file for Azithromycin 500 mg is due for renewal. Please send the current CoPP for Uzbekistan and the batch CoA.

The documents must be legalised and accompanied by a Russian translation.

Regards,
Dilshod Rakhimov
Turon Med Import LLC, Tashkent`,
  },
  {
    id: 'e-1030',
    ref: 'KPE/ENQ/0030',
    received: -7,
    buyerName: 'Nimali Fernando',
    buyerCompany: 'Ceylon Health Traders (Pvt) Ltd',
    buyerEmail: 'nimali@ceylonhealthtraders.lk',
    buyerType: 'Tender agent',
    market: 'LK',
    products: ['p-ofloxacin-ornidazole'],
    urgency: 'Tender deadline',
    deadline: 6,
    assignedTo: 'Nandini Rao',
    classified: -6,
    released: null,
    sent: null,
    subject: 'SPC tender — Ofloxacin + Ornidazole tablets',
    body: `Dear Export Desk,

We are submitting against an SPC tender for Ofloxacin 200 mg + Ornidazole 500 mg tablets. The bid closes in one week and the technical envelope must contain a current Certificate of Analysis.

Please confirm urgently.

Regards,
Nimali Fernando
Ceylon Health Traders (Pvt) Ltd, Colombo`,
  },
  {
    id: 'e-1029',
    ref: 'KPE/ENQ/0029',
    received: -8,
    buyerName: 'Thiri Aung',
    buyerCompany: 'Yangon Medipharm Co Ltd',
    buyerEmail: 'thiri.aung@yangonmedipharm.mm',
    buyerType: 'Distributor',
    market: 'MM',
    products: ['p-metformin-500'],
    urgency: 'Routine',
    deadline: null,
    assignedTo: 'Nandini Rao',
    classified: -7,
    released: null,
    sent: null,
    subject: 'Metformin 500 mg — new registration in Myanmar',
    body: `Dear Sir/Madam,

We would like to register Metformin 500 mg tablets with the Myanmar FDA. Please send the CoPP naming Myanmar and the supporting quality documents.

Thank you,
Thiri Aung
Yangon Medipharm Co Ltd`,
  },
  {
    id: 'e-1028',
    ref: 'KPE/ENQ/0028',
    received: -9,
    buyerName: 'Phạm Hải Yến',
    buyerCompany: 'Mekong Delta Pharma Co Ltd',
    buyerEmail: 'yen.pham@mekongdeltapharma.vn',
    buyerType: 'Tender agent',
    market: 'VN',
    products: ['p-montelukast-10'],
    urgency: 'Tender deadline',
    deadline: 11,
    assignedTo: 'Nandini Rao',
    classified: -8,
    released: null,
    sent: null,
    subject: 'Montelukast 10 mg — DAV lot, documents needed',
    body: `Dear Export Desk,

Please send the CoPP for Vietnam and the current CoA for Montelukast 10 mg tablets. The tender technical envelope requires nine months of remaining document validity.

Regards,
Pham Hai Yen
Mekong Delta Pharma Co Ltd, Can Tho`,
  },

  /* ---------------- Released by RA, awaiting despatch ---------------- */
  {
    id: 'e-1027',
    ref: 'KPE/ENQ/0027',
    received: -6,
    buyerName: 'Carla Villanueva',
    buyerCompany: 'Farmadistribuidora Andina S.A.C.',
    buyerEmail: 'c.villanueva@farmandina.pe',
    buyerType: 'Distributor',
    market: 'PE',
    products: ['p-paracetamol-500'],
    urgency: 'Priority',
    deadline: 30,
    assignedTo: 'Nandini Rao',
    classified: -5,
    released: {
      by: 'Dr Meera Vaidya',
      on: -1,
      note: 'CoPP consularisation date verified against the RA register before release.',
    },
    sent: null,
    subject: 'Paracetamol 500 mg — DIGEMID registration pack',
    body: `Estimados señores,

Solicitamos el expediente de registro para Paracetamol 500 mg tabletas, incluyendo CoPP consularizado y certificado de libre venta.

Saludos cordiales,
Carla Villanueva
Farmadistribuidora Andina S.A.C., Lima`,
  },
  {
    id: 'e-1026',
    ref: 'KPE/ENQ/0026',
    received: -7,
    buyerName: 'Rodrigo Estrada',
    buyerCompany: 'Distribuidora Farmacéutica Quetzal S.A.',
    buyerEmail: 'r.estrada@dfquetzal.gt',
    buyerType: 'Distributor',
    market: 'GT',
    products: ['p-paracetamol-500'],
    urgency: 'Routine',
    deadline: null,
    assignedTo: 'Nandini Rao',
    classified: -6,
    released: {
      by: 'Dr Meera Vaidya',
      on: -2,
      note: 'Apostille copies confirmed on file; pack cleared for the Central American corridor.',
    },
    sent: null,
    subject: 'Paracetamol 500 mg — Central American corridor',
    body: `Buenos días,

Deseamos evaluar su Paracetamol 500 mg para distribución regional. Favor enviar documentación técnica y certificado de libre venta apostillado.

Atentamente,
Rodrigo Estrada
Distribuidora Farmacéutica Quetzal S.A., Ciudad de Guatemala`,
  },

  /* ---------------- Sent ---------------------------------------------- */
  {
    id: 'e-1025',
    ref: 'KPE/ENQ/0025',
    received: -11,
    buyerName: 'Adaeze Nwafor',
    buyerCompany: 'Crest Pharma Nigeria Ltd',
    buyerEmail: 'a.nwafor@crestpharma.ng',
    buyerType: 'Distributor',
    market: 'NG',
    products: ['p-paracetamol-500'],
    urgency: 'Priority',
    deadline: null,
    assignedTo: 'Faisal Merchant',
    classified: -10,
    released: {
      by: 'Dr Meera Vaidya',
      on: -5,
      note: 'Artwork version 3.0 confirmed as the current approved mock-up.',
    },
    sent: -4,
    subject: 'Paracetamol 500 mg — NAFDAC dossier',
    body: `Dear Export Desk,

Please provide the complete NAFDAC dossier support documents for Paracetamol 500 mg tablets, including approved artwork.

Regards,
Adaeze Nwafor
Crest Pharma Nigeria Ltd, Onitsha`,
  },
  {
    id: 'e-1024',
    ref: 'KPE/ENQ/0024',
    received: -16,
    buyerName: 'Aziza Yusupova',
    buyerCompany: 'Samarkand Pharm Trade LLC',
    buyerEmail: 'a.yusupova@samarkandpharm.uz',
    buyerType: 'Distributor',
    market: 'UZ',
    products: ['p-paracetamol-500'],
    urgency: 'Routine',
    deadline: null,
    assignedTo: 'Pranav Shetty',
    classified: -15,
    released: {
      by: 'Dr Meera Vaidya',
      on: -10,
      note: 'Russian translation of the CoPP attached to the outgoing pack.',
    },
    sent: -9,
    subject: 'Paracetamol 500 mg — import file for Uzbekistan',
    body: `Hello,

We are opening an import file for Paracetamol 500 mg tablets. Please send the legalised document set.

Regards,
Aziza Yusupova
Samarkand Pharm Trade LLC`,
  },
  {
    id: 'e-1023',
    ref: 'KPE/ENQ/0023',
    received: -22,
    buyerName: 'Josphat Kimani',
    buyerCompany: 'Rift Valley Pharmaceuticals Ltd',
    buyerEmail: 'j.kimani@riftvalleypharma.co.ke',
    buyerType: 'Distributor',
    market: 'KE',
    products: ['p-paracetamol-500'],
    urgency: 'Routine',
    deadline: null,
    assignedTo: 'Faisal Merchant',
    classified: -21,
    released: {
      by: 'Dr Meera Vaidya',
      on: -17,
      note: 'Standard Kenya pack; no deviations.',
    },
    sent: -16,
    subject: 'Repeat order documentation — Paracetamol 500 mg',
    body: `Dear Export Desk,

Kindly resend the current document set for Paracetamol 500 mg tablets for our PPB retention file.

Regards,
Josphat Kimani
Rift Valley Pharmaceuticals Ltd, Nairobi`,
  },
];

export const ENQUIRIES: Enquiry[] = SPECS.map((spec) => ({
  id: spec.id,
  reference: spec.ref,
  receivedAt: seedDate(spec.received),
  buyerName: spec.buyerName,
  buyerCompany: spec.buyerCompany,
  buyerEmail: spec.buyerEmail,
  buyerType: spec.buyerType,
  market: spec.market,
  productIds: spec.products,
  urgency: spec.urgency,
  deadline: spec.deadline === null ? null : seedDate(spec.deadline),
  assignedTo: spec.assignedTo,
  classifiedAt: spec.classified === null ? null : seedDate(spec.classified),
  review: spec.released
    ? {
        releasedBy: spec.released.by,
        releasedAt: seedDate(spec.released.on),
        note: spec.released.note,
      }
    : null,
  sentAt: spec.sent === null ? null : seedDate(spec.sent),
  subject: spec.subject,
  body: spec.body,
  draft: null,
}));
