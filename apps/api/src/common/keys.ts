import { createHash, timingSafeEqual } from 'node:crypto';
import { type CanActivate, type ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { config } from '../config.js';
import { ApiError } from './errors.js';

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Constant-time comparison, so the answer never leaks how much of a key was right. */
export function keyMatches(given: string | undefined, expected: string | undefined) {
  return Boolean(given && expected) && timingSafeEqual(digest(given!), digest(expected!));
}

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    if (!config.ADMIN_API_KEY) throw new ApiError('WRITES_DISABLED', HttpStatus.FORBIDDEN);
    if (keyMatches(context.switchToHttp().getRequest<Request>().get('x-api-key'), config.ADMIN_API_KEY)) return true;
    throw new ApiError('UNAUTHORIZED', HttpStatus.UNAUTHORIZED);
  }
}

/** Limits each client IP. The web server renders for many visitors, so it is exempt. */
@Injectable()
export class RateLimitGuard extends ThrottlerGuard {
  protected override async shouldSkip(context: ExecutionContext) {
    return keyMatches(context.switchToHttp().getRequest<Request>().get('x-internal-key'), config.INTERNAL_API_KEY);
  }
}
