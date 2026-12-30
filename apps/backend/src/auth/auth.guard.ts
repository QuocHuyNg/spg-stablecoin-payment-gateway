import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { verifyHmacSha256 } from "@spg/shared";
import { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "./auth.service";

export const ROLES_KEY = "spg_roles";
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class JwtRolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
    private readonly prisma: PrismaService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const authHeader: string | undefined = req.headers["authorization"];
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new UnauthorizedException("Missing Bearer token");
    }
    const token = authHeader.slice(7);
    const payload = this.authService.verifyJwt(token);

    const dbUser = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!dbUser || dbUser.status !== "ACTIVE") {
      throw new UnauthorizedException("User account is locked or not found");
    }
    req.user = {
      id: dbUser.id,
      email: dbUser.email,
      role: dbUser.role,
      merchantId: dbUser.merchantId,
    };

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredRoles && requiredRoles.length > 0 && !requiredRoles.includes(dbUser.role)) {
      throw new ForbiddenException("Insufficient role permissions (SPG-RBAC-403)");
    }
    return true;
  }
}

@Injectable()
export class MerchantHmacGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const apiKey = req.headers["x-api-key"] as string | undefined;
    const timestamp = req.headers["x-timestamp"] as string | undefined;
    const signature = req.headers["x-signature"] as string | undefined;

    if (!apiKey || !timestamp || !signature) {
      throw new UnauthorizedException("Missing HMAC authentication headers (SPG-AUTH-401)");
    }

    const config = await this.prisma.merchantConfig.findUnique({
      where: { apiKeyId: apiKey },
      include: { merchant: true },
    });
    if (!config || config.merchant.status !== "ACTIVE") {
      throw new UnauthorizedException("Invalid merchant API key or merchant suspended");
    }

    const rawBody =
      req.rawBody && Buffer.isBuffer(req.rawBody)
        ? req.rawBody.toString("utf8")
        : JSON.stringify(req.body || {});
    const valid = verifyHmacSha256(config.apiSecret, rawBody, timestamp, signature);
    if (!valid) {
      throw new UnauthorizedException("Invalid HMAC signature (SPG-AUTH-401)");
    }

    req.merchant = config.merchant;
    req.merchantConfig = config;
    return true;
  }
}

