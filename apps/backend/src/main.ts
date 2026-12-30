import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

// Allow JSON.stringify to safely serialize Prisma BigInt columns (nonce, blockNumber, lastReservedNonce)
(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  app.enableCors({ origin: true, credentials: true });
  const port = Number(process.env.API_PORT || 4000);
  await app.listen(port);
  console.log(`[SPG API] Listening on port ${port}`);
}

bootstrap();

