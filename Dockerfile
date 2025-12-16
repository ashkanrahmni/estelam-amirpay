FROM node:20-alpine AS builder

WORKDIR /estelam-switch-app

COPY package*.json ./
COPY tsconfig*.json ./
COPY nest-cli.json ./

RUN npm i --legacy-peer-deps

COPY . .

RUN npm run build

FROM node:20-alpine AS production

WORKDIR /estelam-switch-app

ARG PORT=4500
ARG NODE_ENV=production

xENV PORT=${PORT}
ENV NODE_ENV=${NODE_ENV}

COPY package*.json ./

RUN npm i --legacy-peer-deps && npm cache clean --force

COPY --from=builder /estelam-switch-app/dist ./dist
COPY --from=builder /estelam-switch-app/public ./public
COPY --from=builder /estelam-switch-app/views ./views

RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001 && \
    chown -R nestjs:nodejs /app

USER nestjs

EXPOSE ${PORT}

HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:' + process.env.PORT, (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

CMD ["node", "dist/main.js"]

