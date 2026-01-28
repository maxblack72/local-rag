import express from "express";
import bodyParser from "body-parser";
import { retrieve, listFiles } from "./rag.js";
import { askLLM } from "./llm.js";

const app = express();
app.use(bodyParser.json());

// Endpoint principale di chat
app.post("/chat", async (req, res) => {
  const { question, topK = 5, fileFilter = null } = req.body;

  try {
    console.log(`\n🔍 Query: "${question}"`);
    
    const chunks = await retrieve(question, topK, fileFilter);
    
    if (chunks.length === 0) {
      return res.json({ 
        answer: "No relevant documents found. Did you run 'npm run ingest'?",
        sources: []
      });
    }
    
    console.log(`📚 Retrieved ${chunks.length} chunks`);
    chunks.forEach((c, i) => {
      console.log(`   ${i + 1}. [${c.file}] distance: ${c.distance?.toFixed(4)}`);
    });
    
    const context = chunks.map(c => c.text).join("\n\n");

    const prompt = [
      { 
        role: "system", 
        content: "You are a helpful assistant. Answer ONLY using the provided context. If the answer is not in the context, say you don't know. Be concise and accurate."
      },
      { 
        role: "user", 
        content: `Context:\n${context}\n\nQuestion: ${question}`
      }
    ];

    console.log("🤖 Asking LLM...");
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

// Nuovo endpoint per listare i file disponibili
app.get("/files", async (req, res) => {
  try {
    const files = await listFiles();
    res.json({ files });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.listen(3000, () => {
  console.log("🚀 Server running on http://localhost:3000");
  console.log("📖 Endpoints:");
  console.log("   POST /chat - Ask questions");
  console.log("   GET  /files - List indexed files");
  console.log("   GET  /health - Health check");
});