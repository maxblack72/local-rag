import fs from "fs";
import { embed } from "./embed.js";

function chunkText(text, maxChars = 1000) {
  const chunks = [];
  for (let i = 0; i < text.length; i += maxChars) {
    chunks.push(text.slice(i, i + maxChars));
  }
  return chunks;
}

async function ingestFiles() {
  const docs = [];
  const vectors = [];

  const files = fs.readdirSync("data/uploads").filter(f => f !== ".DS_Store");

  for (const file of files) {
    const text = fs.readFileSync(`data/uploads/${file}`, "utf8");
    const chunks = chunkText(text);
    for (const chunk of chunks) {
      docs.push(chunk);
      vectors.push(await embed(chunk));
    }
  }

  fs.writeFileSync("store/vectors.json", JSON.stringify({ docs, vectors }, null, 2));
}

ingestFiles();
