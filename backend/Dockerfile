
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install --omit=dev

COPY . .

RUN mkdir -p uploads/activities

EXPOSE 5001

CMD ["npm", "start"]
