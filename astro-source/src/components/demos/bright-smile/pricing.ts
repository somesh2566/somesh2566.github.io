// Bright Smile Dental: price list and currency, shared by the page (server render) and the estimator script.
// Change the currency symbol here only. Prices are illustrative for this concept.
export const CURRENCY = '$';

export type Treatment = {
  id: string;
  name: string;
  short: string;
  min: number;
  max: number;
  perUnit?: string; // when quantity applies, e.g. "per implant"
  maxQty?: number;
  includes: string[];
};

export const treatments: Treatment[] = [
  {
    id: 'clean',
    name: 'Check-up and clean',
    short: 'Exam, scale and polish',
    min: 90,
    max: 140,
    includes: ['Full exam with a dentist', 'Scale and polish by a hygienist', 'Digital x-rays if you are due them'],
  },
  {
    id: 'whitening',
    name: 'Teeth whitening',
    short: 'In-chair or take-home trays',
    min: 350,
    max: 600,
    includes: ['Shade check before and after', 'Custom trays you keep', 'Sensitivity gel'],
  },
  {
    id: 'aligners',
    name: 'Clear aligners',
    short: 'Straighten without metal braces',
    min: 2800,
    max: 5500,
    includes: ['3D scan, no messy moulds', 'All aligner sets and check-ins', 'Retainers at the end'],
  },
  {
    id: 'implant',
    name: 'Dental implant',
    short: 'Replaces a missing tooth, crown included',
    min: 2400,
    max: 4200,
    perUnit: 'per implant',
    maxQty: 4,
    includes: ['3D scan and planning visit', 'Implant, abutment and crown', 'Follow-up visits for a year'],
  },
];

export const PLAN_MONTHS = [6, 12, 24];
export const PLAN_MIN = 500; // payment plans start at this total

export const money = (n: number) => `${CURRENCY}${Math.round(n).toLocaleString('en-US')}`;
