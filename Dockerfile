FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY packages ./packages
RUN npm ci --install-links
COPY . .
RUN npm run check

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3001 DB_PATH=/data/dagglimt.sqlite BIND_ADDRESS=0.0.0.0
COPY package*.json ./
COPY packages ./packages
RUN npm ci --omit=dev --install-links
COPY server ./server
COPY --from=build /app/dist ./dist
RUN mkdir -p /data
EXPOSE 3001
CMD ["node", "server/index.js"]
