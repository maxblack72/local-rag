import fs from "fs";
import path from "path";
import { embed } from "./embed.js";
import { ChromaClient } from "chromadb";

<<<<<<< HEAD
const client = new ChromaClient({ path: "http://localhost:8000" });
const collection = await client.getCollection({ name: "docs" })
  .catch(async () => await client.createCollection({ name: "docs" }));

function chunkText(text, chunkSize = 200) {
  const words = text.split(/\s+/);
  const chunks = [];
  for (let i = 0; i < words.length; i += chunkSize) {
    chunks.push(words.slice(i, i + chunkSize).join(" "));
=======
function chunkText(text, maxChars = 1000) {
  const chunks = [];
  for (let i = 0; i < text.length; i += maxChars) {
    chunks.push(text.slice(i, i + maxChars));
>>>>>>> main
  }
  return chunks;
}

<<<<<<< HEAD
async function ingest() {
  const folder = path.join("data", "uploads");
  const files = fs.readdirSync(folder);

  for (const file of files) {
    const text = fs.readFileSync(path.join(folder, file), "utf-8");
    const chunks = chunkText(text);

    for (let i = 0; i < chunks.length; i++) {
      const vector = await embed(chunks[i]);
      await collection.add({
        ids: [`${file}-${i}`],
        embeddings: [vector],
        metadatas: [{ file, chunk_id: i }],
        documents: [chunks[i]],
      });
    }
  }

  console.log("Ingestion complete.");
}

ingest();
=======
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
>>>>>>> main
