FROM node:22-alpine
WORKDIR /app
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ARG NEXT_PUBLIC_CHAIN_ID=11155111
ARG NEXT_PUBLIC_TOKEN_ADDRESS=0x36236d0Fd0466386BfeCD7E6093aed16985F9c4f
ARG NEXT_PUBLIC_TOKEN_SYMBOL=tUSDP
ARG NEXT_PUBLIC_TOKEN_DECIMALS=6
ARG NEXT_PUBLIC_EXPLORER_URL=https://sepolia.etherscan.io
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_CHAIN_ID=$NEXT_PUBLIC_CHAIN_ID
ENV NEXT_PUBLIC_TOKEN_ADDRESS=$NEXT_PUBLIC_TOKEN_ADDRESS
ENV NEXT_PUBLIC_TOKEN_SYMBOL=$NEXT_PUBLIC_TOKEN_SYMBOL
ENV NEXT_PUBLIC_TOKEN_DECIMALS=$NEXT_PUBLIC_TOKEN_DECIMALS
ENV NEXT_PUBLIC_EXPLORER_URL=$NEXT_PUBLIC_EXPLORER_URL
COPY package.json ./
COPY packages/shared ./packages/shared
COPY apps/gateway-web ./apps/gateway-web
RUN npm install --workspace=packages/shared --workspace=apps/gateway-web --include-workspace-root
RUN npm run build --workspace=packages/shared
RUN npm run build --workspace=apps/gateway-web
EXPOSE 3000
CMD ["npx", "next", "start", "apps/gateway-web", "-p", "3000"]

