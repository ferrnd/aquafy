import type { Row } from '../sources/fishbase.js';

export const HABITATS = [
  'rivers-and-streams',
  'lakes',
  'swamps-and-floodplains',
  'caves',
  'estuaries',
  'mangroves',
  'tide-pools',
  'seagrass-beds',
  'reefs',
  'rocky-bottoms',
  'sandy-and-muddy-bottoms',
  'coastal-seas',
  'open-ocean',
  'deep-sea',
  'polar-seas',
] as const;
export type HabitatSlug = (typeof HABITATS)[number];

const ECOLOGY_FLAGS: [HabitatSlug, string[]][] = [
  ['rivers-and-streams', ['Stream']],
  ['lakes', ['Lakes']],
  ['swamps-and-floodplains', ['MarshesSwamps']],
  ['caves', ['Caves', 'Cave', 'Cave2', 'CaveAnchialine']],
  ['estuaries', ['Estuaries']],
  ['mangroves', ['Mangroves']],
  ['tide-pools', ['TidePools', 'Intertidal']],
  ['seagrass-beds', ['SeaGrassBeds']],
  ['reefs', ['CoralReefs', 'ReefExclusive', 'DropOffs', 'ReefFlats']],
  ['rocky-bottoms', ['Rocky', 'HardBottom']],
  ['sandy-and-muddy-bottoms', ['Sand', 'Mud', 'SoftBottom']],
  ['coastal-seas', ['Neritic', 'SubLittoral']],
  ['open-ocean', ['Oceanic', 'Epipelagic']],
  ['deep-sea', ['Mesopelagic', 'Bathypelagic', 'Abyssopelagic', 'Hadopelagic']],
];

export function habitatsOf(input: {
  ecology: Row[];
  saltwater: boolean;
  zone: string | null;
  climate: string | null;
  depthMaxM: number | null;
  waterBodyKinds: Set<string>;
}): HabitatSlug[] {
  const found = new Set<HabitatSlug>();
  for (const [habitat, flags] of ECOLOGY_FLAGS) {
    if (input.ecology.some((row) => flags.some((flag) => Boolean(row[flag])))) found.add(habitat);
  }
  if (input.waterBodyKinds.has('RIVER')) found.add('rivers-and-streams');
  if (input.waterBodyKinds.has('LAKE')) found.add('lakes');
  if (input.zone === 'REEF_ASSOCIATED') found.add('reefs');
  if (input.zone === 'PELAGIC_NERITIC') found.add('coastal-seas');
  if (input.zone === 'PELAGIC_OCEANIC') found.add('open-ocean');
  if (input.zone === 'BATHYPELAGIC' || input.zone === 'BATHYDEMERSAL') found.add('deep-sea');
  if (input.saltwater && input.climate === 'POLAR') found.add('polar-seas');
  if (input.saltwater && input.zone === 'DEMERSAL' && input.depthMaxM !== null && input.depthMaxM <= 200) {
    found.add('coastal-seas');
  }
  return HABITATS.filter((habitat) => found.has(habitat));
}
