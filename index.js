import express from "express";
import { retrieve } from "./rag.js";
import { askLLM } from "./llm.js";

const app = express();
app.use(express.json());

app.post("/chat", async (req, res) => {
  const context = await retrieve(req.body.question);

  const answer = await askLLM([
    {
      role: "system",
      content: "Answer using ONLY the provided context. If missing, say you don't know."
    },
    {
      role: "user",
      content: `
Context:
${context.join("\n\n")}

Question:
${req.body.question}
`
    }
  ]);

  res.json({ answer });
});

app.listen(3000);
