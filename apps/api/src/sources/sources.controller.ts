import type { PrismaClient } from '@aquafy/database';
import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { Docs } from '../common/docs.js';
import { InjectPrisma } from '../common/prisma.js';
import { dataOf } from '../common/schemas.js';

const source = z
  .object({
    id: z.string(),
    name: z.string(),
    url: z.string(),
    license: z.string(),
    licenseUrl: z.string().nullable(),
    version: z.string(),
    retrievedAt: z.string(),
  })
  .meta({ id: 'DataSource' });

@ApiTags('About the data')
@Controller('sources')
export class SourcesController {
  constructor(@InjectPrisma() private readonly prisma: PrismaClient) {}

  @Get()
  @Docs('Databases behind the catalogue, with version and license', dataOf(z.array(source)))
  async list() {
    const rows = await this.prisma.dataSource.findMany({ orderBy: { name: 'asc' } });
    return { data: rows.map((row) => ({ ...row, retrievedAt: row.retrievedAt.toISOString().slice(0, 10) })) };
  }
}
