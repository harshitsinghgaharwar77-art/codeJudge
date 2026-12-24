FROM node:24-alpine

WORKDIR /app/api-service

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

EXPOSE 5001

CMD ["node", "server.js"]
