FROM node:20-alpine

WORKDIR /app

COPY services/client/package*.json ./
RUN npm install

COPY services/client/ ./
COPY proto/ ./proto/

RUN npm run build

EXPOSE 4003

CMD ["node", "dist/index.js"]
