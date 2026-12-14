FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY src ./src
COPY public ./public
COPY README.md LICENSE ./
EXPOSE 7000
USER node
CMD ["node", "src/index.js"]
