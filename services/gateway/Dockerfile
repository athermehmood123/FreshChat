FROM node:20-alpine

WORKDIR /app

COPY services/gateway/package*.json ./
RUN npm install

COPY services/gateway/ ./
COPY proto/ ./proto/

RUN npm run build

EXPOSE 4000

CMD ["node", "dist/index.js"]
