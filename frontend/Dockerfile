# Frontend DPPForge : build React puis sert le dossier build/ en statique.
# Un seul conteneur, un seul port (${FRONTEND_PORT:-8022}).
FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install

COPY . .

# L'API est joignable via l'origin public du deploiement (meme host, port backend)
ARG REACT_APP_API_URL
ENV REACT_APP_API_URL=$REACT_APP_API_URL

# Prefixe d'URL sous lequel le SPA est servi (ex: /app quand nginx proxifie
# www.dppforge.com/app/ vers ce conteneur). Vide = racine.
ARG PUBLIC_URL
ENV PUBLIC_URL=$PUBLIC_URL

RUN npm run build

# --- image finale : serveur statique ---
FROM nginx:alpine

COPY --from=build /app/build /usr/share/nginx/html

# SPA : toute route inconnue renvoie index.html
COPY <<'EOF' /etc/nginx/conf.d/default.conf
server {
    listen 80;
    server_name _;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
EOF

EXPOSE 80
