// Ossature project list. Fictional practice, fictional buildings, invented towns.
import type { DrawingKey } from './drawings';

export type Project = {
  slug: string;
  name: string;
  type: string;
  place: string;
  year: number;
  area: number;
  structure: string;
  status: string;
  /** owner-supplied photograph (AI-PROMPTS.md), 3:2 exterior */
  photo: string;
  /** owner-supplied interior photograph, 4:5, where one exists */
  interior?: string;
  /** real material photo shown beside the drawing until the building photo arrives */
  material: 'concrete-boardform' | 'concrete-light';
  materialLabel: string;
  drawing: DrawingKey;
  drawingLabel: string;
  /** one sentence for the work list */
  summary: string;
  /** the project view */
  text: [string, string];
};

export const projects: Project[] = [
  {
    slug: 'long-library',
    name: 'The Long Library',
    type: 'Public library',
    place: 'Marnhout',
    year: 2024,
    area: 4200,
    structure: 'Board-marked concrete, oak fins',
    status: 'Completed',
    photo: 'project-long-library',
    interior: 'interior-library',
    material: 'concrete-boardform',
    materialLabel: 'Board-marked concrete',
    drawing: 'longLibrary',
    drawingLabel: 'Axonometric',
    summary: 'One reading room, sixty metres long, under a single concrete roof.',
    text: [
      'One reading room, sixty metres long, under a single concrete roof. Oak fins on the long facade filter the afternoon sun, so the tables by the window never need blinds.',
      'The tower at the end holds the quiet room. It is lit from all four sides and has no shelves at all: people bring one book up and read it.',
    ],
  },
  {
    slug: 'public-baths',
    name: 'Public Baths',
    type: 'Bathhouse',
    place: 'Kessbrück',
    year: 2022,
    area: 2850,
    structure: 'In-situ concrete vaults',
    status: 'Completed',
    photo: 'project-public-baths',
    interior: 'interior-baths',
    material: 'concrete-light',
    materialLabel: 'In-situ concrete',
    drawing: 'publicBaths',
    drawingLabel: 'Long section',
    summary: 'Three vaults over three pools, each with a round skylight over the water.',
    text: [
      'Three vaults, three pools. Each vault has an oculus over the water, so a disc of light crosses the bathers slowly through the day.',
      'There are no ceilings and no cladding. The structure is the interior, and the concrete was poured to be touched with wet hands.',
    ],
  },
  {
    slug: 'two-courts',
    name: 'School of Two Courts',
    type: 'Primary school',
    place: 'Ostervale',
    year: 2021,
    area: 5600,
    structure: 'Concrete frame, timber cloister',
    status: 'Completed',
    photo: 'project-school-two-courts',
    material: 'concrete-boardform',
    materialLabel: 'Concrete frame',
    drawing: 'twoCourts',
    drawingLabel: 'Ground floor plan',
    summary: 'Sixteen classrooms around two planted courts, joined by a timber cloister.',
    text: [
      'Sixteen classrooms open onto two planted courts. The timber cloister is the corridor, the wet-weather playground and the place parents wait at three o’clock.',
      'Every classroom has daylight from two sides and a door straight to the court. Nobody walks down a corridor without a window.',
    ],
  },
  {
    slug: 'civic-hall',
    name: 'Civic Hall',
    type: 'Town hall',
    place: 'Lindqvarn',
    year: 2019,
    area: 3900,
    structure: 'Glulam columns, concrete roof slab',
    status: 'Completed',
    photo: 'project-civic-hall',
    material: 'concrete-light',
    materialLabel: 'Concrete roof slab',
    drawing: 'civicHall',
    drawingLabel: 'South elevation',
    summary: 'A deep roof on fifteen timber columns, with the council chamber at street level.',
    text: [
      'A roof deep enough to stand under in the rain, carried on fifteen laminated timber columns. The colonnade is public ground at every hour.',
      'The council chamber sits behind glass at street level, so anyone walking past can see the town being run.',
    ],
  },
  {
    slug: 'covered-market',
    name: 'Covered Market',
    type: 'Market hall',
    place: 'Arnsholm',
    year: 2017,
    area: 2400,
    structure: 'Timber sawtooth roof, timber columns',
    status: 'Completed',
    photo: 'project-covered-market',
    interior: 'interior-market',
    material: 'concrete-boardform',
    materialLabel: 'Concrete plinth',
    drawing: 'coveredMarket',
    drawingLabel: 'Axonometric',
    summary: 'Six north-facing roof bays give the stalls even light with no glare.',
    text: [
      'Six sawtooth bays face north, so the stalls get even light with no glare and no heat on the produce.',
      'The floor is the old street, lifted, numbered and relaid. Traders kept their pitches through the whole build.',
    ],
  },
  {
    slug: 'chapel',
    name: 'Chapel of Rest',
    type: 'Chapel and garden',
    place: 'Santa Ileria',
    year: 2015,
    area: 180,
    structure: 'Concrete, timber porch',
    status: 'Completed',
    photo: 'project-chapel-of-rest',
    material: 'concrete-light',
    materialLabel: 'Cast concrete',
    drawing: 'chapel',
    drawingLabel: 'Axonometric',
    summary: 'A ten-metre concrete room in a walled garden, lit by two slots of daylight.',
    text: [
      'A ten-metre concrete cube in a walled gravel garden. One slot of light on the east wall, one in the roof, nothing else.',
      'The timber porch is the only warm surface you touch on the way in. It was the first building the practice finished.',
    ],
  },
];

export const area = (n: number) => n.toLocaleString('en-GB');
