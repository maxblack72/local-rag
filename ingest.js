import fs from "fs";
import path from "path";
import { ChromaClient } from "chromadb";
import { embed } from "./embed.js";

// Chunking intelligente con overlap
function chunkText(text, chunkSize = 1000, overlap = 200) {
  const chunks = [];
  let start = 0;
  
  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    chunks.push(text.slice(start, end));
    start += chunkSize - overlap;
  }
  
  return chunks;
}

async function ingestFiles() {
  console.log("🚀 Connessione a ChromaDB...");
  
  const client = new ChromaClient({ path: "http://localhost:8000" });
  
  // Ricrea la collection (cancella quella vecchia se esiste)
  try {
    await client.deleteCollection({ name: "docs" });
    console.log("🗑️  Collection vecchia eliminata");
  } catch (e) {
    // Collection non esisteva, ok
  }
  
  const collection = await client.createCollection({
    name: "docs",
    metadata: { "hnsw:space": "cosine" } // Usa similarità coseno
  });
  
  console.log("✅ Collection 'docs' creata\n");
  
  const uploadsDir = "data/uploads";
  
  if (!fs.existsSync(uploadsDir)) {
    console.error("❌ Directory data/uploads non trovata!");
    return;
  }
  
  const files = fs.readdirSync(uploadsDir).filter(f => 
    f !== ".DS_Store" && !f.startsWith(".")
  );
  
  if (files.length === 0) {
    console.log("⚠️  Nessun file trovato in data/uploads");
    return;
  }
  
  let totalChunks = 0;
  
  for (const file of files) {
    const filePath = path.join(uploadsDir, file);
    const stats = fs.statSync(filePath);
    
    console.log(`📄 Processing: ${file} (${(stats.size / 1024).toFixed(2)} KB)`);
    
    try {
      const text = fs.readFileSync(filePath, "utf8");
      const chunks = chunkText(text);
      
      console.log(`   └─ ${chunks.length} chunks`);
      
      // Batch processing per efficienza
      const batchSize = 100;
      
      for (let i = 0; i < chunks.length; i += batchSize) {
        const batch = chunks.slice(i, i + batchSize);
        const batchIds = [];
        const batchEmbeddings = [];
        const batchDocuments = [];
        const batchMetadata = [];
        
        for (let j = 0; j < batch.length; j++) {
          const chunkIndex = i + j;
          const chunk = batch[j];
          
          const embedding = await embed(chunk);
          
          batchIds.push(`${file}_chunk_${chunkIndex}`);
          batchEmbeddings.push(embedding);
          batchDocuments.push(chunk);
          batchMetadata.push({
            file: file,
            chunk_index: chunkIndex,
            file_size: stats.size,
            created_at: new Date().toISOString()
          });
          
          totalChunks++;
          
          // Progress
          if ((chunkIndex + 1) % 10 === 0 || chunkIndex === chunks.length - 1) {
            process.stdout.write(`\r   └─ Embedded: ${chunkIndex + 1}/${chunks.length}`);
          }
        }
        
        // Add batch to ChromaDB
        await collection.add({
          ids: batchIds,
          embeddings: batchEmbeddings,
          documents: batchDocuments,
          metadatas: batchMetadata
        });
      }
      
      console.log(" ✅");
      
    } catch (error) {
      console.error(`\n❌ Errore nel processare ${file}:`, error.message);
    }
  }
  
  // Statistiche finali
  const count = await collection.count();
  
  console.log("\n" + "=".repeat(50));
  console.log("✨ Ingest completato!");
  console.log(`📊 Statistiche:`);
  console.log(`   • File processati: ${files.length}`);
  console.log(`   • Chunks in ChromaDB: ${count}`);
  console.log("=".repeat(50));
}

ingestFiles().catch(console.error);