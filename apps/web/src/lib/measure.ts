import type { useTranslations } from 'next-intl';
import type { FishCard } from './client-api';

type Format = (value: number, options?: { maximumSignificantDigits?: number }) => string;

const rounded = { maximumSignificantDigits: 3 } as const;

/** 2.2 → "2.2 cm", 4.1 m for anything over a metre. */
export function formatLength(cm: number, format: Format) {
  return cm >= 100 ? `${format(cm / 100, rounded)} m` : `${format(cm, rounded)} cm`;
}

export function formatWeight(grams: number, format: Format) {
  if (grams >= 1_000_000) return `${format(grams / 1_000_000, rounded)} t`;
  return grams >= 1000 ? `${format(grams / 1000, rounded)} kg` : `${format(grams, rounded)} g`;
}

export const formatDepth = (metres: number, format: Format) => `${format(Math.round(metres))} m`;

/** "24 to 28 °C" as 24–28, or one bound when the other is unknown. Null without data. */
export function formatRange(range: { min: number | null; max: number | null }, unit: string, format: Format) {
  const { min, max } = range;
  const suffix = unit && ` ${unit}`;
  if (min === null && max === null) return null;
  if (min === null || max === null || min === max) return `${format((min ?? max)!)}${suffix}`;
  return `${format(min)}–${format(max)}${suffix}`;
}

const STEPS = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500];

/** Length of the scale bar for a fish: the longest round number under 40% of its body. */
export function scaleBar(lengthCm: number) {
  const step = STEPS.findLast((value) => value <= lengthCm * 0.4) ?? STEPS[0]!;
  return { cm: step, share: step / lengthCm };
}

/**
 * Width of a cutout for each unit of body length. Fishes lie along the picture,
 * so it is 1, except for those that stand, as seahorses and penguins do.
 */
export const widthPerLength = ({ cutout, group }: Pick<FishCard, 'cutout' | 'group'>) =>
  cutout?.width && cutout.height && cutout.height > cutout.width * (group === 'BIRD' ? 1 : 1.5) ? cutout.width / cutout.height : 1;

const SNAKES = ['Acrochordidae', 'Boidae', 'Elapidae', 'Homalopsidae'];

/**
 * Whether the picture can be drawn at the size of the animal. A curled eel or snake is
 * longer than its picture. The length of a shell or mantle leaves out the legs or arms.
 */
export const fitsPicture = ({ bodyShape, cutout, family, lengthType }: Pick<FishCard, 'bodyShape' | 'cutout' | 'family' | 'lengthType'>) =>
  !['CL', 'CW', 'ML'].includes(lengthType ?? '') &&
  !((bodyShape === 'EEL_LIKE' || SNAKES.includes(family.name)) && (cutout?.width ?? 0) <= (cutout?.height ?? 0) * 4);

/** What the picture is when it is not a photo of the living animal. */
export const pictureKind = ({ cutout, lived }: Pick<FishCard, 'cutout' | 'lived'>) =>
  cutout?.isDrawing ? (lived ? 'reconstruction' : 'drawing') : cutout && lived ? 'fossil' : null;

/** "about 2 m, record 4.5 m": the size people meet first, then the exception. */
export function describeSize(fish: Pick<FishCard, 'maxLengthCm' | 'typicalLength' | 'lived'>, t: ReturnType<typeof useTranslations<'card'>>, format: Format) {
  if (!fish.maxLengthCm) return null;
  const max = formatLength(fish.maxLengthCm, format);
  const typical = fish.typicalLength && formatLength(fish.typicalLength.cm, format);
  if (!typical || typical === max) return t('upTo', { length: max });
  if (fish.lived) return t('estimated', { length: typical, max });
  return t(fish.typicalLength!.basis === 'COMMON' ? 'about' : 'adult', { length: typical, max });
}

/** Ocean zones by depth, for the depth gauge. */
export const DEPTH_STOPS = [0, 200, 1000, 4000, 6000, 11000];

/** Position from 0 to 1 on a scale that gives the shallows most of the room. */
export const depthPosition = (metres: number) => Math.min(1, Math.log10(1 + metres / 10) / Math.log10(1 + 11000 / 10));
