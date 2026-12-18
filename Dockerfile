# Stage 1 : Dependances de compilation
FROM node:22-bookworm-slim AS dependencies

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --no-audit --no-fund


# Stage 2 : Dependances de production
FROM node:22-bookworm-slim AS production-dependencies

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --omit=dev --no-audit --no-fund


# Stage 3 : Compilation Next.js
FROM node:22-bookworm-slim AS builder

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=dependencies /app/node_modules ./node_modules

COPY . .

RUN npm run build

RUN test -f .next/standalone/server.js \
    && test ! -f .next/standalone/.env


# Stage 4 : Image finale
FROM node:22-bookworm-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=builder --chown=node:node /app/public ./public

COPY --from=builder --chown=node:node /app/.next/standalone ./

COPY --from=builder --chown=node:node /app/.next/static ./.next/static

COPY --from=production-dependencies --chown=node:node /app/node_modules ./node_modules

COPY --from=builder --chown=node:node /app/scripts ./scripts

RUN mkdir -p .next/cache \
    && chown -R node:node .next

USER node

RUN node -e "require('mysql2/promise'); require('bcryptjs'); console.log('Production dependencies OK')"

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
