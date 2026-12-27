import { createPrismaClient, type PrismaClient } from '@aquafy/database';
import { Global, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import { config } from '../config.js';

export const PRISMA = Symbol('PRISMA');
export const InjectPrisma = () => Inject(PRISMA);

@Global()
@Module({
  providers: [{ provide: PRISMA, useFactory: () => createPrismaClient(config.DATABASE_URL) }],
  exports: [PRISMA],
})
export class PrismaModule implements OnApplicationShutdown {
  constructor(@InjectPrisma() private readonly prisma: PrismaClient) {}

  onApplicationShutdown() {
    return this.prisma.$disconnect();
  }
}
