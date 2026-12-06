# ---- etapa 1: compilar el panel de admin (React) ----
FROM node:20-alpine AS admin-build
WORKDIR /app/admin-panel
COPY admin-panel/package*.json ./
RUN npm install
COPY admin-panel ./
RUN npm run build

# ---- etapa 2: la app real (sitio + panel + API), sin herramientas de build ----
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY backend/package*.json ./backend/
RUN cd backend && npm install --omit=dev

COPY backend ./backend
# el sitio público (los mismos archivos que GitHub Pages)
COPY index.html 404.html robots.txt sitemap.xml ./
COPY css ./css
COPY js ./js
COPY assets ./assets
COPY content ./content
COPY shop ./shop
COPY wikipedia ./wikipedia
COPY privacidad ./privacidad
COPY --from=admin-build /app/admin-panel/dist ./admin-panel/dist

WORKDIR /app/backend
EXPOSE 3000
CMD ["node", "server.js"]
