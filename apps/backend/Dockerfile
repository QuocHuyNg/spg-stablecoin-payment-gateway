FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json ./
COPY prisma ./prisma
COPY packages/shared ./packages/shared
COPY apps/backend ./apps/backend
RUN npm install --workspace=packages/shared --workspace=apps/backend --include-workspace-root
RUN npm run build --workspace=packages/shared
RUN npx prisma generate --schema=prisma/schema.prisma
RUN npm run build --workspace=apps/backend
EXPOSE 4000
CMD ["node", "apps/backend/dist/main.js"]

