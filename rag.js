import { ChromaClient } from "chromadb";
import { embed } from "./embed.js";

const chroma = new ChromaClient({ path: "http://localhost:8000" });
let collection;

async function getCollection() {
  if (!collection) {
    collection = await chroma.getCollection({ name: "docs" });
  }
  return collection;
}

export async function retrieve(question, topK = 5, fileFilter = null) {
  const coll = await getCollection();
  const vector = await embed(question);
  
  const queryParams = {
    queryEmbeddings: [vector],
    nResults: topK
  };
  
  // Opzionale: filtra per file specifico
  if (fileFilter) {
    queryParams.where = { file: fileFilter };
  }
  
  const results = await coll.query(queryParams);
  
  if (!results.documents || results.documents.length === 0) {
    return [];
  }
  
  // Formatta i risultati
  const chunks = results.documents[0].map((doc, i) => ({
    text: doc,
    file: results.metadatas[0][i].file,
    chunk_index: results.metadatas[0][i].chunk_index,
    distance: results.distances ? results.distances[0][i] : null
  }));
  
  return chunks;
}

// Funzione per ottenere tutti i file disponibili
export async function listFiles() {
  const coll = await getCollection();
  const results = await coll.get();
  
  if (!results.metadatas) return [];
  
  const files = new Set(results.metadatas.map(m => m.file));
  return Array.from(files);
}