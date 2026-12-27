import { z } from 'zod';
import { dataOf } from '../common/schemas.js';

export const habitat = z
  .object({ slug: z.string(), name: z.string(), description: z.string(), speciesCount: z.int() })
  .meta({ id: 'Habitat' });

export const habitatList = dataOf(z.array(habitat));
