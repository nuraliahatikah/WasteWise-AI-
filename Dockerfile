# Multi-stage Dockerfile for WasteWise AI (Google Cloud Run / Cloud Build)

# Stage 1: Build frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/client

COPY client/package*.json ./
RUN npm install

COPY client/ ./
RUN npm run build

# Stage 2: Production server runtime
FROM node:20-alpine
WORKDIR /app

ENV NODE_ENV=production

# Install server dependencies
COPY server/package*.json ./server/
WORKDIR /app/server
RUN npm install --omit=dev

# Copy server code
COPY server/ ./

# Copy compiled frontend from Stage 1
COPY --from=frontend-builder /app/client/dist /app/client/dist

# Google Cloud Run assigns PORT at runtime (default: 8080)
ENV PORT=8080
EXPOSE 8080

CMD ["node", "index.js"]
