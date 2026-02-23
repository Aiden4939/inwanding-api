FROM node:20-alpine

WORKDIR /app

# 先複製 package 檔，安裝依賴（可利用快取）
COPY package.json ./
RUN npm install --omit=dev

# 再複製程式碼
COPY server.js ./

ENV NODE_ENV=production
EXPOSE 3000

CMD ["npm", "start"]
