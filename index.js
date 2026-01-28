// index.js
import express from "express";
import bodyParser from "body-parser";
import path from "path";
import { fileURLToPath } from "url";
import { retrieve, listFiles } from "./rag.js";
import { askLLM } from "./llm.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middleware
app.use(bodyParser.json());

// CORS for local development
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Serve static files (web interface)
app.use(express.static('public'));

// Chat endpoint
app.post("/chat", async (req, res) => {
  const { question, topK = 5 } = req.body;

  if (!question) {
    return res.status(400).json({ error: "Question is required" });
  }

  try {
    console.log(`\n🔍 Query: "${question}"`);
    
    const chunks = await retrieve(question, topK);
    
    if (chunks.length === 0) {
      return res.json({ 
        answer: "Non ho trovato documenti rilevanti. Hai eseguito 'npm run ingest'?",
        sources: []
      });
    }

    console.log(`📚 Retrieved ${chunks.length} chunks`);
    
    const context = chunks.map(c => c.text).join("\n\n");

    const prompt = [
      { 
        role: "system", 
        content: "Sei un assistente utile. Rispondi SOLO usando il contesto fornito. Se la risposta non è nel contesto, di' che non lo sai. Sii conciso e accurato."
      },
      { 
        role: "user", 
        content: `Contesto:\n${context}\n\nDomanda: ${question}`
      }
    ];

    console.log("🤖 Chiedendo a LLM...");
    const answer = await askLLM(prompt);
    
    res.json({ 
      answer, 
      sources: chunks.map(c => ({
        file: c.file,
        chunk: c.chunk_index,
        distance: c.distance
      }))
    });
    
  } catch (e) {
    console.error("❌ Error:", e);
    res.status(500).json({ error: e.message });
  }
});

// List indexed files
app.get("/files", async (req, res) => {
  try {
    const files = await listFiles();
    res.json({ files, count: files.length });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// Health check
app.get("/health", (req, res) => {
  res.json({ 
    status: "ok",
    timestamp: new Date().toISOString()
  });
});

// Redirect root to index.html
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("╔════════════════════════════════════════╗");
  console.log("║   🚀 Local RAG Server Started!        ║");
  console.log("╚════════════════════════════════════════╝");
  console.log("");
  console.log(`📱 Web Interface: http://localhost:${PORT}`);
  console.log(`🔌 API Endpoint:  http://localhost:${PORT}/chat`);
  console.log(`📊 Files List:    http://localhost:${PORT}/files`);
  console.log(`💚 Health Check:  http://localhost:${PORT}/health`);
  console.log("");
  console.log("Press Ctrl+C to stop");
});
