FROM node:22-alpine AS build
WORKDIR /app
COPY package.json ./
COPY apps/web/package.json ./apps/web/package.json
COPY apps/pocketbase/package.json ./apps/pocketbase/package.json
RUN npm install --no-audit --no-fund
COPY . .
ARG VITE_POCKETBASE_URL=/pb
ENV VITE_POCKETBASE_URL=${VITE_POCKETBASE_URL}
RUN npm run build --prefix apps/web

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/apps/web/package.json ./apps/web/package.json
COPY --from=build /app/apps/web/. ./apps/web/
COPY --from=build /app/dist ./dist
EXPOSE 3000
CMD ["npm", "run", "start", "--prefix", "apps/web"]
