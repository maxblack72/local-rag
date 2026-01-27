// index.js
import express from "express";
import bodyParser from "body-parser";
import { retrieve } from "./rag.js";
import { askLLM } from "./llm.js";

const app = express();
app.use(bodyParser.json());

app.post("/chat", async (req, res) => {
  const { question } = req.body;

  try {
    const chunks = await retrieve(question);
    const context = chunks.map(c => c.text).join("\n");

    const prompt = [
      { role: "system", content: "Answer ONLY using the context. If not in context, say you don't know." },
      { role: "user", content: `Context:\n${context}\n\nQuestion:\n${question}` }
    ];

    const answer = await askLLM(prompt);
    res.json({ answer, sources: chunks.map(c => c.file) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.listen(3000, () => console.log("Server listening on http://localhost:3000"));
