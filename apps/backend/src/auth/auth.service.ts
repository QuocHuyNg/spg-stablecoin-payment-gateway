import { Injectable, UnauthorizedException } from "@nestjs/common";
import * as crypto from "crypto";
import * as jwt from "jsonwebtoken";
import { PrismaService } from "../prisma/prisma.service";

export interface JwtUserPayload {
  sub: string;
  email: string;
  role: string;
  merchantId: string | null;
}

export interface ReturnTokenPayload {
  customerUserId: string;
  merchantId: string;
  orderId: string;
  merchantOrderCode: string;
}

@Injectable()
export class AuthService {
  private readonly jwtSecret = process.env.JWT_SECRET || "dev-jwt-secret-change-me";
  private readonly returnSecret = process.env.RETURN_TOKEN_SECRET || "dev-return-token-secret-change-me";

  constructor(private readonly prisma: PrismaService) {}

  hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync(password, salt, 64).toString("hex");
    return `scrypt$${salt}$${derived}`;
  }

  verifyPassword(password: string, storedHash: string): boolean {
    if (!storedHash) return false;
    if (storedHash.startsWith("scrypt$")) {
      const parts = storedHash.split("$");
      if (parts.length !== 3) return false;
      const [, salt, expectedHex] = parts;
      const derived = crypto.scryptSync(password, salt, 64);
      const expected = Buffer.from(expectedHex, "hex");
      if (derived.length !== expected.length) return false;
      return crypto.timingSafeEqual(derived, expected);
    }
    // Backward compatibility with legacy SHA-256 hashes from prior seeds
    const legacy = crypto.createHash("sha256").update(password).digest("hex");
    const a = Buffer.from(legacy, "hex");
    const b = Buffer.from(storedHash, "hex");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  async login(email: string, password: string) {
    if (!email || !password) {
      throw new UnauthorizedException("Email and password are required");
    }
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { merchant: true },
    });
    if (!user || !this.verifyPassword(password, user.passwordHash)) {
      throw new UnauthorizedException("Invalid email or password");
    }
    if (user.status !== "ACTIVE") {
      throw new UnauthorizedException("Account is locked");
    }

    const payload: JwtUserPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      merchantId: user.merchantId,
    };
    const accessToken = jwt.sign(payload, this.jwtSecret, { expiresIn: "12h" });

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        merchantId: user.merchantId,
        merchantCode: user.merchant?.merchantCode || null,
        merchantName: user.merchant?.name || null,
      },
    };
  }

  verifyJwt(token: string): JwtUserPayload {
    try {
      return jwt.verify(token, this.jwtSecret) as JwtUserPayload;
    } catch {
      throw new UnauthorizedException("Invalid or expired token");
    }
  }

  verifyReturnToken(token: string): ReturnTokenPayload {
    try {
      return jwt.verify(token, this.returnSecret) as ReturnTokenPayload;
    } catch {
      throw new UnauthorizedException("Invalid or expired shop verification token");
    }
  }
}

