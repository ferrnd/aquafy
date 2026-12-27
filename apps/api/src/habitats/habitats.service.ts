import type { Locale, PrismaClient } from '@aquafy/database';
import { Injectable } from '@nestjs/common';
import { cached } from '../common/cached.js';
import { InjectPrisma } from '../common/prisma.js';

@Injectable()
export class HabitatsService {
  constructor(@InjectPrisma() private readonly prisma: PrismaClient) {}

  private readonly rows = cached(() =>
    this.prisma.habitat.findMany({
      include: { translations: true, _count: { select: { species: true } } },
      orderBy: { id: 'asc' },
    }),
  );

  async list(locale: Locale) {
    return (await this.rows()).map(({ slug, translations, _count }) => {
      const text = translations.find((translation) => translation.locale === locale)!;
      return { slug, name: text.name, description: text.description, speciesCount: _count.species };
    });
  }
}
