#!/bin/bash

echo "🛑 Fermando container ChromaDB esistente..."
docker-compose down

echo ""
echo "🗑️  Rimuovendo container vecchio (se esiste)..."
docker rm -f chromadb 2>/dev/null || true

echo ""
echo "📁 Creando cartella chroma_data/ se non esiste..."
mkdir -p chroma_data

echo ""
echo "🔧 Verificando permessi..."
chmod 777 chroma_data/  # Permessi aperti per Docker

echo ""
echo "🚀 Avviando nuovo container ChromaDB con volume corretto..."
docker-compose up -d

echo ""
echo "⏳ Attendendo che ChromaDB sia pronto (5 secondi)..."
sleep 5

echo ""
echo "✅ Verifica configurazione:"
docker ps | grep chromadb

echo ""
echo "📂 Verifica volume mount:"
docker inspect chromadb | grep -A 5 "Mounts"

echo ""
echo "🔍 Test connessione:"
curl -s http://localhost:8000/api/v2/heartbeat && echo " ✅ ChromaDB risponde!" || echo " ❌ ChromaDB non risponde"

echo ""
echo "📊 Contenuto chroma_data/:"
ls -la chroma_data/

echo ""
echo "✨ Setup completato! Ora esegui: npm run ingest"