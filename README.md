# Setup

## Avvia ChromaDB

npm run chroma:up

## Verifica la connessione

npm run test-chroma

## Fai ingest

npm run ingest

## Verifica che i dati siano stati salvati

npm run test-chroma

## Avvia l'API

npm start

# Use the project

 curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"question":"can I have a baby?"}'

{"answer":"Yes, you can have a baby. The context mentions that all employees are entitled to 52 weeks of Maternity Leave in the UK.","sources":[{"file":"maternity.txt","chunk":0,"distance":0.77949065},{"file":"sick.txt","chunk":0,"distance":0.9793229},{"file":"maternity.txt","chunk":1,"distance":1.0125449},{"file":"policy.txt","chunk":0,"distance":1.0730413}]}%

# Status

curl -X GET http://localhost:3000/health
{"status":"ok"}%

curl -X GET http://localhost:3000/files
{"files":["maternity.txt","policy.txt","sick.txt"]}%
