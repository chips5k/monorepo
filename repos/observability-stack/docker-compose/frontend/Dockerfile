FROM node:18-slim
WORKDIR /app

RUN apt-get update && \
    apt-get install -y ca-certificates && \
    update-ca-certificates
    
RUN npm install express axios prom-client

COPY index.js .

EXPOSE 3000

CMD ["node", "index.js"]