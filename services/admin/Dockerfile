FROM node:20-alpine

WORKDIR /app

COPY services/admin/package*.json ./
RUN npm install

COPY services/admin/ ./
COPY proto/ ./proto/

RUN npm run build

EXPOSE 4002

CMD ["node", "dist/index.js"]
