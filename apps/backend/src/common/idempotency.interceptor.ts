import {
  CallHandler,
  ConflictException,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { Observable, from, of } from "rxjs";
import { finalize, switchMap } from "rxjs/operators";
import { PrismaService } from "../prisma/prisma.service";

/**
 * Stripe-style Idempotency-Key interceptor for write endpoints (POST/PUT/PATCH).
 * Scoped strictly per tenant/actor (BR-01, NFR-08) with in-flight concurrency guard (NFR-03).
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly inFlight = new Set<string>();

  constructor(private readonly prisma: PrismaService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();
    const method: string = req.method;

    if (!["POST", "PUT", "PATCH"].includes(method)) {
      return next.handle();
    }

    const rawKey = req.headers["idempotency-key"] as string | undefined;
    if (!rawKey || rawKey.trim().length < 4) {
      return next.handle();
    }

    // Scope composite key by authenticated tenant / actor to prevent cross-tenant cache leaks
    const tenantScope =
      req.user?.merchantId ||
      req.merchant?.id ||
      req.user?.id ||
      "public";
    const compositeKey = `${tenantScope}:${method}:${req.path}:${rawKey.trim()}`.slice(0, 128);

    const existing = await this.prisma.idempotencyRecord.findUnique({
      where: { key: compositeKey },
    });

    if (existing && existing.expiresAt.getTime() > Date.now()) {
      res.setHeader("X-Idempotency-Replayed", "true");
      res.status(existing.statusCode);
      return of(existing.responseJson);
    }

    if (this.inFlight.has(compositeKey)) {
      throw new ConflictException("A request with this Idempotency-Key is currently in progress");
    }
    this.inFlight.add(compositeKey);

    return next.handle().pipe(
      switchMap((body) =>
        from(
          (async () => {
            try {
              const statusCode = res.statusCode || 200;
              const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
              await this.prisma.idempotencyRecord.upsert({
                where: { key: compositeKey },
                update: {
                  statusCode,
                  responseJson: JSON.parse(JSON.stringify(body ?? {})),
                  expiresAt,
                },
                create: {
                  key: compositeKey,
                  method,
                  path: req.path.slice(0, 255),
                  statusCode,
                  responseJson: JSON.parse(JSON.stringify(body ?? {})),
                  expiresAt,
                },
              });
            } catch {
              // Non-fatal cache write error
            }
            return body;
          })()
        )
      ),
      finalize(() => {
        this.inFlight.delete(compositeKey);
      })
    );
  }
}
