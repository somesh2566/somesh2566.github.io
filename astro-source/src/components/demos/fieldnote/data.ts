// Fieldnote demo data. Everything here is fictional and local: no network, no real companies.

export type TagId = 'pricing' | 'onboarding' | 'integrations' | 'reporting' | 'churn';

export const tags: { id: TagId; label: string }[] = [
  { id: 'pricing', label: 'Pricing' },
  { id: 'onboarding', label: 'Onboarding' },
  { id: 'integrations', label: 'Integrations' },
  { id: 'reporting', label: 'Reporting' },
  { id: 'churn', label: 'Churn risk' },
];

export type Quote = { id: string; text: string; who: string; call: string; tag: TagId; when: string };

// Quotes already in the demo library
export const library: Quote[] = [
  { id: 'l1', text: 'We only renewed because the annual plan came with unlimited viewers.', who: 'Jonas, finance', call: 'Kettle Yard renewal', tag: 'pricing', when: '2 days ago' },
  { id: 'l2', text: 'Our designers never watched a single call until search existed.', who: 'Ruth, design lead', call: 'Oakmoor check-in', tag: 'onboarding', when: '3 days ago' },
  { id: 'l3', text: 'I want every tagged quote to land in our issue tracker as a comment.', who: 'Dev, PM', call: 'Larchfield discovery', tag: 'integrations', when: '4 days ago' },
  { id: 'l4', text: 'The weekly digest is the only report my VP actually reads.', who: 'Ines, research ops', call: 'Bramble & Co interview', tag: 'reporting', when: '5 days ago' },
  { id: 'l5', text: 'If export breaks again before the board meeting, we will look elsewhere.', who: 'Tom, head of product', call: 'Oakmoor check-in', tag: 'churn', when: '6 days ago' },
  { id: 'l6', text: 'Seat pricing made sense once we saw how many people just listen.', who: 'Amara, ops', call: 'Northwick trial', tag: 'pricing', when: '1 week ago' },
  { id: 'l7', text: 'Connecting the dialer took four minutes, which surprised our IT team.', who: 'Leo, support lead', call: 'Kettle Yard renewal', tag: 'integrations', when: '1 week ago' },
  { id: 'l8', text: 'I search for the word refund every Monday morning before standup.', who: 'Priya, CX', call: 'Larchfield discovery', tag: 'reporting', when: '1 week ago' },
  { id: 'l9', text: 'The first import of two years of calls finished overnight.', who: 'Sven, researcher', call: 'Northwick trial', tag: 'onboarding', when: '2 weeks ago' },
  { id: 'l10', text: 'Nobody on the sales side knows where the research lives.', who: 'Hana, PM', call: 'Bramble & Co interview', tag: 'churn', when: '2 weeks ago' },
];

export type Turn = { speaker: 'you' | 'them'; parts: (string | { hl: string; tag: TagId; id: string; pre?: boolean })[] };

// The live transcript in the hero. Highlights are Fieldnote's suggested quotes; clicking one tags it.
export const transcript: { title: string; meta: string; them: string; turns: Turn[] } = {
  title: 'Harbor & Pine, onboarding interview',
  meta: '32 min, recorded 14 Dec',
  them: 'Maya, ops lead',
  turns: [
    { speaker: 'you', parts: ['Walk me through the first week after you signed up.'] },
    {
      speaker: 'them',
      parts: [
        'Honestly, the first week was setup. ',
        { hl: 'We spent three days just getting everyone’s calendars connected.', tag: 'onboarding', id: 't1', pre: true },
        ' After that it was fine.',
      ],
    },
    { speaker: 'you', parts: ['What made you pick a plan?'] },
    {
      speaker: 'them',
      parts: [
        { hl: 'The per-seat price scared finance until we realised viewers were free.', tag: 'pricing', id: 't2' },
        ' And ',
        { hl: 'I’d pay more for a plan where the whole support team can listen in.', tag: 'pricing', id: 't3' },
      ],
    },
    { speaker: 'you', parts: ['Where does it break down today?'] },
    {
      speaker: 'them',
      parts: [
        'Exports. ',
        { hl: 'Every Friday I copy quotes into a slide deck by hand.', tag: 'reporting', id: 't4' },
        ' ',
        { hl: 'If it pushed straight into our tracker I’d never open the deck again.', tag: 'integrations', id: 't5' },
      ],
    },
    { speaker: 'you', parts: ['Anything that nearly made you leave?'] },
    {
      speaker: 'them',
      parts: [
        { hl: 'When search missed a quote I knew was there, I stopped trusting it for a week.', tag: 'churn', id: 't6' },
      ],
    },
  ],
};

// Waveform tile captions (seconds -> line)
export const captions: { t: number; who: string; text: string }[] = [
  { t: 0, who: 'You', text: 'So what happens when a customer mentions pricing?' },
  { t: 6, who: 'Maya', text: 'Someone writes it in a doc, and the doc disappears.' },
  { t: 12, who: 'You', text: 'And if you need it three months later?' },
  { t: 17, who: 'Maya', text: 'I scrub through recordings at double speed. For hours.' },
  { t: 24, who: 'You', text: 'What would you rather do?' },
  { t: 28, who: 'Maya', text: 'Type the word and hear the moment. That’s it.' },
];
export const waveDuration = 34;

// Mini chart tile: weekly mentions per theme, 12 weeks
export const themes: { id: string; label: string; weeks: number[] }[] = [
  { id: 'export', label: 'Export', weeks: [4, 6, 5, 9, 12, 11, 15, 19, 17, 24, 28, 26] },
  { id: 'pricing', label: 'Pricing', weeks: [14, 12, 15, 13, 11, 16, 10, 9, 12, 8, 7, 9] },
  { id: 'setup', label: 'Setup', weeks: [22, 19, 17, 18, 14, 12, 13, 9, 8, 7, 6, 5] },
];
