# Setup

1. npm init -y
2. npm install express openai @xenova/transformers
3. node -v  # must be >=18

# Add test data

mkdir -p data/uploads store
echo "Company vacation policy: 25 days per year." > data/uploads/policy.txt
echo "Sick leave requires medical certificate after 3 days." > data/uploads/sick.txt
create file store/vectors.json

# Run ingestion (once)

node ingest.js  

store/vectors.json is populated

# Start project

node index.js

starts API

curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"question":"How many vacation days do employees have?"}'

{"answer":"Employees have 25 vacation days per year according to the provided context."}