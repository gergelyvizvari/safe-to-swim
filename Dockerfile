# Safe to Swim API for self-hosting (Hetzner/Coolify). The web app stays a static build.
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY api ./api
COPY server ./server
COPY shared ./shared
COPY public/data ./public/data
COPY supabase/migrations ./supabase/migrations
COPY supabase/imports ./supabase/imports
# One-off migration helper: copies the catalogue from Supabase into this stack's database.
COPY scripts/copy-database.mjs ./scripts/copy-database.mjs
ENV PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:8080/health || exit 1
CMD ["node", "server/index.js"]
