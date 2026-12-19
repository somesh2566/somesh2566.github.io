// Noise Works: an independent record label and record shop. Everything here is fictional and illustrative.
export type Release = {
  cat: string; // catalogue number
  artist: string;
  title: string;
  format: string;
  year: number;
  price: number;
  sleeve: string; // AI image name (sleeve-1 ... sleeve-6)
  look: 'stack' | 'lamp' | 'tape' | 'line' | 'lido' | 'cut'; // typographic fallback sleeve
  alt: string;
};

export const releases: Release[] = [
  { cat: 'NW031', artist: 'Pale Kites', title: 'Night Bus Hymns', format: 'LP', year: 2026, price: 24, sleeve: 'sleeve-1', look: 'stack', alt: 'Sleeve of Night Bus Hymns by Pale Kites: overlapping orange and blue risograph circles on off-white paper' },
  { cat: 'NW030', artist: 'Lowlight', title: 'Streetlamp', format: '12-inch EP', year: 2026, price: 14, sleeve: 'sleeve-2', look: 'lamp', alt: 'Sleeve of Streetlamp by Lowlight: a grainy black and white photo of one streetlight on a wet empty road' },
  { cat: 'NW029', artist: 'Marrow Bay', title: 'Tape & Tide', format: 'LP', year: 2026, price: 22, sleeve: 'sleeve-3', look: 'tape', alt: 'Sleeve of Tape & Tide by Marrow Bay: a torn-paper collage of sea photographs and bright pink tape' },
  { cat: 'NW028', artist: 'Juniper Static', title: 'Green Line', format: '12-inch', year: 2025, price: 12, sleeve: 'sleeve-4', look: 'line', alt: 'Sleeve of Green Line by Juniper Static: a single green neon line glowing on a black wall' },
  { cat: 'NW027', artist: 'The Deep End Club', title: 'Lido', format: 'LP', year: 2025, price: 22, sleeve: 'sleeve-5', look: 'lido', alt: 'Sleeve of Lido by The Deep End Club: a sunlit swimming pool from above with one yellow inflatable ring' },
  { cat: 'NW026', artist: 'Ottoline Ray', title: 'Cut Outs', format: 'LP', year: 2025, price: 22, sleeve: 'sleeve-6', look: 'cut', alt: 'Sleeve of Cut Outs by Ottoline Ray: a hand-cut red paper shape on a deep purple background' },
];

export const latest = releases[0];
export const tracks: [string, string][] = [
  ['Last stop, Dalton Road', '3:41'],
  ['Upper deck', '4:12'],
  ['Hymn for the 4:10', '5:03'],
  ['Condensation', '2:58'],
  ['Kites', '3:36'],
  ['The driver waved', '4:20'],
  ['Sodium', '3:09'],
  ['Home before light', '6:14'],
];
export const formats = [
  { id: 'lp-black', label: 'Black vinyl LP', note: 'With a printed inner sleeve and download code', price: 24 },
  { id: 'lp-clear', label: 'Smoke vinyl LP', note: 'Limited to 300, hand-numbered', price: 27 },
  { id: 'cd', label: 'CD in a card wallet', note: '', price: 12 },
  { id: 'digital', label: 'Download', note: 'WAV, FLAC or MP3', price: 8 },
];

export type Gig = { day: string; date: string; iso: string; who: string; with: string; doors: string; price: number | null };
export const gigs: Gig[] = [
  { day: 'Sat', date: '19 Dec', iso: '2026-12-19', who: 'Pale Kites', with: 'Night Bus Hymns launch, with Lowlight', doors: '19:30', price: 12 },
  { day: 'Fri', date: '8 Jan', iso: '2027-01-08', who: 'Marrow Bay', with: 'With Fen Choir', doors: '19:30', price: 10 },
  { day: 'Sat', date: '16 Jan', iso: '2027-01-16', who: 'Juniper Static', with: 'Live set, then records until late', doors: '20:00', price: 8 },
  { day: 'Fri', date: '29 Jan', iso: '2027-01-29', who: 'Ottoline Ray', with: 'Solo, seated', doors: '19:00', price: 10 },
  { day: 'Sat', date: '6 Feb', iso: '2027-02-06', who: 'The Deep End Club', with: 'Lido played in full, on the shop speakers', doors: '18:00', price: null },
];

export const crates = [
  { name: 'New in', count: 'This week’s 140' },
  { name: 'Noise Works', count: 'Every record we’ve made' },
  { name: 'Indie and guitar', count: '900 or so' },
  { name: 'Soul and funk', count: '650' },
  { name: 'Electronic', count: '700' },
  { name: 'Jazz', count: '420' },
  { name: 'Folk and world', count: '380' },
  { name: 'Second-hand, £4', count: 'Whatever came in' },
];

export const gbp = (n: number) => `£${n % 1 ? n.toFixed(2) : n}`;
