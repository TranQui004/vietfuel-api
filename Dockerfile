# VietFuel API v2 — Lightweight Production Dockerfile (Debian slim for prebuilt better-sqlite3)
FROM node:22-slim

ENV NODE_ENV=production \
    TZ=Asia/Ho_Chi_Minh \
    PORT=3000

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm install --no-save tsx

COPY tsconfig.json ./
COPY src ./src
COPY cli ./cli
COPY public ./public

RUN mkdir -p /app/data

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["npx", "tsx", "src/node.ts"]
