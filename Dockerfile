FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS build
WORKDIR /app
ENV SVELTEKIT_ADAPTER=node
COPY . .
RUN npm run build:local-container

FROM node:24-bookworm-slim AS app
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=56000
ENV BODY_SIZE_LIMIT=Infinity
ENV APP_TARGET_MODE=fake_local
ENV SESSION_PROCESSING_WORKER_ENABLED=false
ENV SESSION_PROCESSING_QUEUE_ADAPTER=fake_local
ENV CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER=private_local
ENV CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT=/var/lib/mementos/private-storage
ENV US020_CONTENT_LOGGING_DISABLED=true
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY --from=build /app/build ./build
COPY --from=build /app/src/lib/server/db/migrations ./migrations
RUN mkdir -p /var/lib/mementos/private-storage && chown -R node:node /var/lib/mementos
USER node
EXPOSE 56000
CMD ["node", "build"]

FROM app AS worker
USER root
RUN apt-get update \
	&& apt-get install -y --no-install-recommends ffmpeg tini \
	&& rm -rf /var/lib/apt/lists/*
COPY --from=build /app/build-worker ./build-worker
COPY --from=build /app/src/lib/server/db/migrations ./migrations
RUN test -s /app/build-worker/worker-entry.js \
	&& chown -R node:node /app/build-worker /app/migrations /var/lib/mementos
USER node
ENTRYPOINT ["tini", "--"]
CMD ["node", "build-worker/worker-entry.js"]
