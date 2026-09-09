import type { Product } from '@/lib/types';

/**
 * The Kalyx export portfolio. Codes follow the internal convention
 * KX-<line>-<sequence> used on the batch record and the CoA.
 */
export const PRODUCTS: Product[] = [
  {
    id: 'p-paracetamol-500',
    inn: 'Paracetamol',
    dosageForm: 'Tablet',
    strength: '500 mg',
    category: 'Analgesic / antipyretic',
    line: 'Oral solids',
    code: 'KX-OS-101',
    shelfLifeMonths: 36,
  },
  {
    id: 'p-amoxicillin-500',
    inn: 'Amoxicillin',
    dosageForm: 'Capsule',
    strength: '500 mg',
    category: 'Anti-infective',
    line: 'Oral solids',
    code: 'KX-OS-114',
    shelfLifeMonths: 24,
  },
  {
    id: 'p-metformin-500',
    inn: 'Metformin hydrochloride',
    dosageForm: 'Tablet',
    strength: '500 mg',
    category: 'Antidiabetic',
    line: 'Oral solids',
    code: 'KX-OS-122',
    shelfLifeMonths: 36,
  },
  {
    id: 'p-azithromycin-500',
    inn: 'Azithromycin',
    dosageForm: 'Tablet',
    strength: '500 mg',
    category: 'Anti-infective',
    line: 'Oral solids',
    code: 'KX-OS-131',
    shelfLifeMonths: 24,
  },
  {
    id: 'p-cefixime-200',
    inn: 'Cefixime',
    dosageForm: 'Capsule',
    strength: '200 mg',
    category: 'Anti-infective',
    line: 'Oral solids',
    code: 'KX-OS-138',
    shelfLifeMonths: 24,
  },
  {
    id: 'p-ibuprofen-susp',
    inn: 'Ibuprofen',
    dosageForm: 'Oral suspension',
    strength: '100 mg / 5 mL',
    category: 'Analgesic / antipyretic',
    line: 'Oral liquids',
    code: 'KX-OL-204',
    shelfLifeMonths: 24,
  },
  {
    id: 'p-ofloxacin-ornidazole',
    inn: 'Ofloxacin + Ornidazole',
    dosageForm: 'Tablet',
    strength: '200 mg + 500 mg',
    category: 'Anti-infective',
    line: 'Oral solids',
    code: 'KX-OS-146',
    shelfLifeMonths: 24,
  },
  {
    id: 'p-ceftriaxone-1g',
    inn: 'Ceftriaxone sodium',
    dosageForm: 'Sterile powder for injection',
    strength: '1 g vial',
    category: 'Anti-infective',
    line: 'Sterile injectables',
    code: 'KX-SI-301',
    shelfLifeMonths: 24,
  },
  {
    id: 'p-domperidone-susp',
    inn: 'Domperidone',
    dosageForm: 'Oral suspension',
    strength: '1 mg / mL',
    category: 'Gastrointestinal',
    line: 'Oral liquids',
    code: 'KX-OL-211',
    shelfLifeMonths: 24,
  },
  {
    id: 'p-montelukast-10',
    inn: 'Montelukast sodium',
    dosageForm: 'Tablet',
    strength: '10 mg',
    category: 'Respiratory',
    line: 'Oral solids',
    code: 'KX-OS-155',
    shelfLifeMonths: 24,
  },
];

export const PRODUCT_BY_ID = new Map(PRODUCTS.map((p) => [p.id, p]));

/** "Paracetamol Tablet 500 mg" — the form used in tables and reply drafts. */
export function productLabel(product: Product): string {
  return `${product.inn} ${product.dosageForm} ${product.strength}`;
}
