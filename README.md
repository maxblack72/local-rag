# Setup

1. npm init -y
2. npm install express openai @xenova/transformers
3. node -v  # must be >=18

# Add test data

mkdir -p data/uploads store
echo "Company vacation policy: 25 days per year." > data/uploads/policy.txt
echo "Sick leave requires medical certificate after 3 days." > data/uploads/sick.txt

# Run ingestion (once)

node ingest.js  

store is populated

# Start project

node index.js

starts API
