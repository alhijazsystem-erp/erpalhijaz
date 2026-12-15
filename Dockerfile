# Multi-stage production Dockerfile for AL HIJAZ GARMENT ERP
FROM node:20-alpine AS base

# Stage 1: Install dependencies
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

# Stage 2: Build source
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG ERP_SESSION_SECRET=AlHijazGarmentERP_2026_DefaultSessionSecret_9xK7mP2qR8vW4nT6
ENV ERP_SESSION_SECRET=$ERP_SESSION_SECRET
ENV NEXT_TELEMETRY_DISABLED 1
RUN npm run build

# Stage 3: Production runner
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1
ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy standalone build and static assets
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/scripts/migrate_to_postgres.js ./scripts/migrate_to_postgres.js

# Persist data & uploads directories for ERP database and factory photos
RUN mkdir -p /app/.data /app/public/uploads && chown -R nextjs:nodejs /app/.data /app/public/uploads
VOLUME ["/app/.data", "/app/public/uploads"]

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
