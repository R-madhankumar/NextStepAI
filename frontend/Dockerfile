# Stage 1: Build
# Node 20 LTS builds the Vite production bundle.
# VITE_API_BASE_URL is injected at build time so the compiled JS points at the
# correct backend URL when the container starts.
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --silent

ARG VITE_API_BASE_URL=http://localhost:8080/api
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

COPY . .
RUN npm run build

# Stage 2: Serve
# nginx:alpine serves static files with SPA routing support.
# No Node.js or build tools in the final image (~8 MB total).
FROM nginx:stable-alpine AS runtime

RUN rm /etc/nginx/conf.d/default.conf

COPY nginx.conf /etc/nginx/conf.d/app.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
