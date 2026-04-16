FROM node:20-alpine

WORKDIR /app

COPY services/auth/package*.json ./
RUN npm install

COPY services/auth/ ./
COPY proto/ ./proto/

RUN npm run build

EXPOSE 4001

CMD ["node", "dist/index.js"]
