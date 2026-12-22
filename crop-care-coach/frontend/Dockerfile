# Stage 1: Build Vite static bundle
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install --no-audit --no-fund

COPY . .

# Browser-accessible API URL (never use Docker-internal hostname here)
ARG VITE_API_BASE_URL=http://localhost:4000
ARG VITE_OPENWEATHER_KEY=""
ARG VITE_DATAGOVIN_KEY=""

ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_OPENWEATHER_KEY=$VITE_OPENWEATHER_KEY \
    VITE_DATAGOVIN_KEY=$VITE_DATAGOVIN_KEY

RUN npm run build

# Stage 2: Serve with Nginx + SPA fallback
FROM nginx:1.27-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz >/dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]
