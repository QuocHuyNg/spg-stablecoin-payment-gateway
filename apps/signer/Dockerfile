FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json ./
COPY prisma ./prisma
COPY packages/shared ./packages/shared
COPY apps/signer ./apps/signer
RUN npm install --workspace=apps/signer --include-workspace-root
RUN npx prisma generate --schema=prisma/schema.prisma
RUN npm run build --workspace=apps/signer
EXPOSE 4100
CMD ["node", "apps/signer/dist/main.js"]

