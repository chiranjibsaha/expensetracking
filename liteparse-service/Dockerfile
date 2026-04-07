FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY server.js .

RUN mkdir -p /tmp/liteparse-uploads

EXPOSE 3001

CMD ["node", "server.js"]
