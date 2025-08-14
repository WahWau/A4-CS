# syntax=docker/dockerfile:1
# CrediNube API · Dockerfile ENDURECIDO — solución de referencia
# Buenas prácticas: base LTS mantenida y fijada por digest, multi-etapa,
# solo dependencias de producción, usuario sin privilegios, sin secretos en la imagen.
#
# Fija el digest real que obtengas con:
#   docker buildx imagetools inspect node:24-slim
# y reemplaza la línea FROM por:  FROM node:24-slim@sha256:<digest>
ARG NODE_IMAGE=node:24-slim

# ---------- Etapa 1: dependencias ----------
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

# ---------- Etapa 2: ejecución ----------
FROM ${NODE_IMAGE}
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node src ./src
# El secreto JWT se inyecta en tiempo de ejecución (docker compose / gestor de secretos), nunca con ENV.
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/server.js"]
