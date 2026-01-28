# 🤖 Local RAG System

Sistema di Retrieval-Augmented Generation (RAG) completamente locale con interfaccia web, ChromaDB e LM Studio.

## ✨ Features

- 💬 **Interfaccia Web moderna** - Chat UI intuitiva
- 🔍 **Ricerca semantica** - ChromaDB con HNSW index
- 🤖 **LLM locale** - Integrazione con LM Studio
- 📚 **Multi-documento** - Indicizza tutti i file .txt
- 🎨 **Admin Panel** - Gestione documenti e monitoraggio

## 🚀 Quick Start

### 1. Requisiti

- Node.js >= 18
- Docker e Docker Compose
- LM Studio (scarica da https://lmstudio.ai)

### 2. Installazione

```bash
# Clona/scarica il progetto
cd local-rag

# Installa dipendenze
npm install

# Crea le directory necessarie
mkdir -p data/uploads chroma_data
```

### 3. Avvia ChromaDB

```bash
# Con docker-compose (consigliato)
docker-compose up -d

# Oppure con Docker direttamente
docker run -d \
  --name chromadb \
  -p 8000:8000 \
  -v $(pwd)/chroma_data:/chroma/chroma \
  -e IS_PERSISTENT=TRUE \
  chromadb/chroma:latest

# Verifica che sia attivo
curl http://localhost:8000/api/v1/heartbeat
```

### 4. Configura LM Studio

1. Apri LM Studio
2. Scarica un modello (es: `Qwen 2.5 Coder 3B Instruct`)
3. Vai su **Local Server** → **Start Server**
4. Verifica che sia su `http://localhost:1234`

### 5. Aggiungi documenti

```bash
# Aggiungi file .txt in data/uploads/
echo "Politica ferie: 25 giorni all'anno" > data/uploads/policy.txt
echo "Malattia richiede certificato dopo 3 giorni" > data/uploads/sick.txt

# Oppure copia i tuoi file
cp /path/to/your/documents/*.txt data/uploads/
```

### 6. Fai l'ingest

```bash
npm run ingest
```

Output atteso:
```
🚀 Connessione a ChromaDB (Docker)...
✅ ChromaDB connesso!
📄 Processing: policy.txt (0.05 KB)
   └─ 1 chunks creati
   └─ Embedded: 1/1 ✅
✨ Ingest completato!
```

### 7. Avvia il server

```bash
npm start
```

### 8. Usa l'interfaccia web

Apri il browser su: **http://localhost:3000**

## 📖 Utilizzo

### Interfaccia Web

- **Chat**: http://localhost:3000
- **Admin Panel**: http://localhost:3000/admin.html

### API Endpoints

#### POST /chat
```bash
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"question":"Quanti giorni di ferie?"}'
```

Response:
```json
{
  "answer": "Secondo la policy aziendale, i dipendenti hanno 25 giorni di ferie all'anno.",
  "sources": [
    {"file": "policy.txt", "chunk": 0, "distance": 0.234}
  ]
}
```

#### GET /files
```bash
curl http://localhost:3000/files
```

Response:
```json
{
  "files": ["policy.txt", "sick.txt"],
  "count": 2
}
```

#### GET /health
```bash
curl http://localhost:3000/health
```

## 🛠️ Comandi NPM

```bash
npm start           # Avvia il server web
npm run ingest      # Processa e indicizza documenti
npm run chroma:up   # Avvia ChromaDB
npm run chroma:down # Ferma ChromaDB
npm run chroma:logs # Mostra logs ChromaDB
```

## 📁 Struttura Progetto

```
local-rag/
├── data/
│   └── uploads/          # I tuoi documenti .txt
├── chroma_data/          # Database vettoriale (auto-creato)
├── public/               # Interfaccia web
│   ├── index.html        # Chat UI
│   └── admin.html        # Admin panel
├── embed.js              # Modello di embedding
├── ingest.js             # Script di indicizzazione
├── index.js              # API server
├── llm.js                # Connessione LM Studio
├── rag.js                # Logica di retrieval
├── docker-compose.yml    # Configurazione ChromaDB
└── package.json
```

## 🔧 Configurazione

### Cambiare modello LM Studio

Modifica `llm.js`:
```javascript
model: "qwen2.5-coder-3b-instruct", // Cambia qui
```

### Modificare dimensione chunks

Modifica `ingest.js`:
```javascript
chunkText(text, chunkSize = 1000, overlap = 200)
//               ↑ Cambia qui      ↑ E qui
```

### Cambiare numero di risultati

Modifica `index.js`:
```javascript
const { question, topK = 5 } = req.body;
//                      ↑ Cambia qui
```

## 🐛 Troubleshooting

### ChromaDB non si connette

```bash
# Verifica che il container sia attivo
docker ps | grep chroma

# Vedi i logs
docker logs chromadb

# Riavvia
docker-compose down
docker-compose up -d
```

### LM Studio non risponde

1. Verifica che il server locale sia avviato in LM Studio
2. Controlla che sia sulla porta 1234
3. Prova: `curl http://localhost:1234/v1/models`

### Dati non si salvano in chroma_data/

```bash
# Verifica il volume mount
docker inspect chromadb | grep -A 5 "Mounts"

# Ricrea container con volume corretto
docker-compose down
rm -rf chroma_data && mkdir chroma_data
docker-compose up -d
```

### Ingest fallisce

```bash
# Verifica che i file siano leggibili
ls -la data/uploads/

# Verifica encoding (devono essere UTF-8)
file data/uploads/*.txt

# Test connessione ChromaDB
curl http://localhost:8000/api/v1/heartbeat
```

## 🎯 Prossimi Miglioramenti

- [ ] Upload file tramite web UI
- [ ] Supporto PDF e DOCX
- [ ] Multi-language support
- [ ] Autenticazione utenti
- [ ] Export conversazioni
- [ ] Fine-tuning parametri retrieval

## 📄 Licenza

MIT

## 🤝 Contributi

Pull requests sono benvenute!

---

Made with ❤️ using ChromaDB, LM Studio, and Node.js
