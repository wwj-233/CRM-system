FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install && npm install -g ts-node typescript
COPY . .
RUN mkdir -p uploads/audio uploads/images uploads/contracts
EXPOSE 5000
CMD ["npx", "ts-node", "src/server.ts"]
