export const COMPANY = {
  name: 'Kalyx Pharma Exports Pvt. Ltd.',
  shortName: 'Kalyx Pharma Exports',
  site: 'Plot 214/A, GIDC Ankleshwar, Bharuch 393002, Gujarat, India',
  accreditations: ['WHO-GMP', 'EU-GMP'],
  lines: ['Oral solids', 'Oral liquids', 'Small-volume sterile injectables'],
  headcount: 180,
  exportDeskSize: 4,
  marketsServed: 40,
  email: 'exports@kalyxpharma.com',
  phone: '+91 2646 22 4180',
  cin: 'U24239GJ2009PTC057412',
} as const;

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  initials: string;
  /** Regulatory affairs sign off pack releases; the export desk prepares them. */
  canRelease: boolean;
}

export const TEAM: TeamMember[] = [
  {
    id: 'u-adesh',
    name: 'Anjali Deshmukh',
    role: 'Export Desk Lead',
    initials: 'AD',
    canRelease: false,
  },
  {
    id: 'u-fmerc',
    name: 'Faisal Merchant',
    role: 'Export Executive — Africa',
    initials: 'FM',
    canRelease: false,
  },
  {
    id: 'u-nrao',
    name: 'Nandini Rao',
    role: 'Export Executive — Asia & LATAM',
    initials: 'NR',
    canRelease: false,
  },
  {
    id: 'u-pshet',
    name: 'Pranav Shetty',
    role: 'Export Executive — CIS',
    initials: 'PS',
    canRelease: false,
  },
  {
    id: 'u-mvaid',
    name: 'Dr Meera Vaidya',
    role: 'Head — Regulatory Affairs',
    initials: 'MV',
    canRelease: true,
  },
];

export const TEAM_BY_NAME = new Map(TEAM.map((m) => [m.name, m]));

export const RELEASER = TEAM.find((m) => m.canRelease)!;

/** Signature block used at the foot of every drafted reply. */
export const SIGNATURE_ROLE = 'Export Desk';
