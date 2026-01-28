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

// RELEVANCE THRESHOLD
// Distance 0.0 = identical, 1.0 = completely different
// For cosine similarity: < 0.5 = relevant, > 0.7 = not relevant
const RELEVANCE_THRESHOLD = 0.6;

// Chat endpoint with quality control
app.post("/chat", async (req, res) => {
  const { question, topK = 5, strictMode = true } = req.body;

  if (!question) {
    return res.status(400).json({ error: "Question is required" });
  }

  try {
    console.log(`\n🔍 Query: "${question}"`);
    console.log(`   Strict mode: ${strictMode ? 'ON' : 'OFF'}`);
    
    const chunks = await retrieve(question, topK);
    
    if (chunks.length === 0) {
      return res.json({ 
        answer: "❌ I haven't found any relevant documents. Did you run 'npm run ingest' to index your documents?",
        sources: [],
        warning: "no_documents"
      });
    }

    // FILTER 1: Check chunk relevance
    const relevantChunks = chunks.filter(c => c.distance < RELEVANCE_THRESHOLD);
    
    console.log(`📚 Retrieved ${chunks.length} chunks`);
    console.log(`✅ Relevant chunks (distance < ${RELEVANCE_THRESHOLD}): ${relevantChunks.length}`);
    
    chunks.forEach((c, i) => {
      const relevant = c.distance < RELEVANCE_THRESHOLD ? '✅' : '⚠️';
      console.log(`   ${relevant} ${i + 1}. [${c.file}] distance: ${c.distance?.toFixed(4)}`);
    });

    // FILTER 2: If no chunk is relevant enough, warn the user
    if (strictMode && relevantChunks.length === 0) {
      return res.json({
        answer: "⚠️ I couldn't find sufficiently relevant information to answer this question with confidence. The available documents don't seem to contain specific information on this topic.\n\nTry to:\n- Rephrase the question more specifically\n- Verify that the right documents have been uploaded\n- Disable strict mode if you want a less conservative answer",
        sources: chunks.map(c => ({
          file: c.file,
          chunk: c.chunk_index,
          distance: c.distance,
          relevant: false
        })),
        warning: "low_relevance"
      });
    }

    // Use only relevant chunks, or all if strict mode is off
    const chunksToUse = strictMode ? relevantChunks : chunks;
    const context = chunksToUse.map(c => c.text).join("\n\n---\n\n");

    // IMPROVED PROMPT to prevent hallucinations
    const prompt = [
      { 
        role: "system", 
        content: `You are a precise and reliable legal assistant. Follow these rules STRICTLY:

1. Answer ONLY and EXCLUSIVELY using information present in the provided context
2. If the context doesn't contain sufficient information to answer, clearly state: "I don't have enough information in the context to answer this question"
3. DO NOT invent, deduce, or assume information that is not explicitly in the context
4. If you're uncertain, admit it
5. Cite specifically which parts of the context you use to answer
6. If the question requires complex legal interpretation, suggest consulting a lawyer
7. Use clear and precise language
8. If there are ambiguities in the context, point them out

IMPORTANT: It's better to say "I don't know" than to make up an answer.`
      },
      { 
        role: "user", 
        content: `CONTEXT (from available sources):\n${context}\n\n---\n\nQUESTION: ${question}\n\nRemember: answer ONLY based on the context above. If there isn't enough information, say so clearly.`
      }
    ];

    console.log("🤖 Asking LLM...");
    const answer = await askLLM(prompt);
    
    // FILTER 3: Check if the LLM admitted uncertainty
    const uncertaintyPhrases = [
      "don't have information",
      "cannot answer",
      "context doesn't contain",
      "not specified",
      "don't find",
      "don't have enough",
      "not sure",
      "insufficient information"
    ];
    
    const isUncertain = uncertaintyPhrases.some(phrase => 
      answer.toLowerCase().includes(phrase)
    );

    res.json({ 
      answer, 
      sources: chunksToUse.map(c => ({
        file: c.file,
        chunk: c.chunk_index,
        distance: c.distance,
        relevant: c.distance < RELEVANCE_THRESHOLD
      })),
      metadata: {
        total_chunks: chunks.length,
        relevant_chunks: relevantChunks.length,
        threshold: RELEVANCE_THRESHOLD,
        strict_mode: strictMode,
        uncertain: isUncertain
      }
    });
    
  } catch (e) {
    console.error("❌ Error:", e);
    res.status(500).json({ error: e.message });
  }
});

// New endpoint to test retrieval relevance
app.post("/test-retrieval", async (req, res) => {
  const { question, topK = 10 } = req.body;

  try {
    const chunks = await retrieve(question, topK);
    
    const analysis = chunks.map((c, i) => ({
      rank: i + 1,
      file: c.file,
      distance: c.distance,
      relevant: c.distance < RELEVANCE_THRESHOLD,
      preview: c.text.substring(0, 200) + "...",
      chunk_index: c.chunk_index
    }));

    res.json({
      question,
      threshold: RELEVANCE_THRESHOLD,
      analysis,
      summary: {
        total: chunks.length,
        relevant: chunks.filter(c => c.distance < RELEVANCE_THRESHOLD).length,
        irrelevant: chunks.filter(c => c.distance >= RELEVANCE_THRESHOLD).length
      }
    });

  } catch (e) {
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
  console.log(`📱 Web Interface:  http://localhost:${PORT}`);
  console.log(`🔌 API Endpoint:   http://localhost:${PORT}/chat`);
  console.log(`🧪 Test Retrieval: http://localhost:${PORT}/test-retrieval`);
  console.log(`📊 Files List:     http://localhost:${PORT}/files`);
  console.log(`💚 Health Check:   http://localhost:${PORT}/health`);
  console.log("");
  console.log(`⚙️  Relevance Threshold: ${RELEVANCE_THRESHOLD}`);
  console.log(`   (Distance < ${RELEVANCE_THRESHOLD} = relevant)`);
  console.log("");
  console.log("Press Ctrl+C to stop");
});