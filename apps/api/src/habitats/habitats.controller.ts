import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { Docs } from '../common/docs.js';
import { notFound } from '../common/errors.js';
import { currentLocale } from '../common/locale.js';
import { dataOf, localeQuery } from '../common/schemas.js';
import { habitat, habitatList } from './habitats.schemas.js';
import { HabitatsService } from './habitats.service.js';

const slugParam = z.object({ slug: z.string().toLowerCase().max(60) });

@ApiTags('Habitats and places')
@Controller('habitats')
export class HabitatsController {
  constructor(private readonly habitats: HabitatsService) {}

  @Get()
  @Docs('Habitats with the number of species in each one', habitatList)
  async list(@Query({ schema: localeQuery }) _: unknown) {
    return { data: await this.habitats.list(currentLocale()) };
  }

  @Get(':slug')
  @Docs('One habitat', dataOf(habitat), { notFound: true })
  async one(
    @Param({ schema: slugParam }) { slug }: z.output<typeof slugParam>,
    @Query({ schema: localeQuery }) _: unknown,
  ) {
    const found = (await this.habitats.list(currentLocale())).find((item) => item.slug === slug);
    if (!found) throw notFound('HABITAT_NOT_FOUND');
    return { data: found };
  }
}
