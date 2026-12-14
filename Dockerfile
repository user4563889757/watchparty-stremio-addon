FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY src ./src
COPY public ./public
COPY README.md LICENSE ./
RUN mkdir -p /app/data
EXPOSE 7000
CMD ["node", "src/index.js"]
