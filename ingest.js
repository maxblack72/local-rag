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
  console.log("🚀 Connessione a ChromaDB (Docker)...");
  
  try {
    // IMPORTANTE: usa http://localhost:8000 per Docker
    const client = new ChromaClient({ 
      path: "http://localhost:8000"
    });
    
    // Test connessione
    const heartbeat = await client.heartbeat();
    console.log("✅ ChromaDB connesso! Heartbeat:", heartbeat);
    
    // Verifica versione
    const version = await client.version();
    console.log("📦 ChromaDB version:", version);
    
    // Lista collections esistenti
    const collections = await client.listCollections();
    console.log("📚 Collections esistenti:", collections.length);
    
    // Ricrea la collection (cancella quella vecchia se esiste)
    try {
      await client.deleteCollection({ name: "docs" });
      console.log("🗑️  Collection 'docs' vecchia eliminata");
    } catch (e) {
      console.log("ℹ️  Nessuna collection da eliminare");
    }
    
    const collection = await client.createCollection({
      name: "docs",
      metadata: { "hnsw:space": "cosine" }
    });
    
    console.log("✅ Collection 'docs' creata\n");
    
    const uploadsDir = "data/uploads";
    
    if (!fs.existsSync(uploadsDir)) {
      console.error(`❌ Directory ${uploadsDir} non trovata!`);
      console.log("Creala con: mkdir -p data/uploads");
      return;
    }
    
    const files = fs.readdirSync(uploadsDir).filter(f => 
      f !== ".DS_Store" && !f.startsWith(".")
    );
    
    if (files.length === 0) {
      console.log(`⚠️  Nessun file trovato in ${uploadsDir}`);
      console.log("Aggiungi dei file .txt nella cartella data/uploads");
      return;
    }
    
    console.log(`📂 Trovati ${files.length} file da processare\n`);
    
    let totalChunks = 0;
    
    for (const file of files) {
      const filePath = path.join(uploadsDir, file);
      const stats = fs.statSync(filePath);
      
      console.log(`📄 Processing: ${file} (${(stats.size / 1024).toFixed(2)} KB)`);
      
      try {
        const text = fs.readFileSync(filePath, "utf8");
        const chunks = chunkText(text);
        
        console.log(`   └─ ${chunks.length} chunks creati`);
        
        // Process in batches
        const batchSize = 50;
        
        for (let i = 0; i < chunks.length; i += batchSize) {
          const batch = chunks.slice(i, Math.min(i + batchSize, chunks.length));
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
            if ((chunkIndex + 1) % 5 === 0 || chunkIndex === chunks.length - 1) {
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
    console.log(`   • Total vectors: ${totalChunks}`);
    console.log("=".repeat(50));
    
  } catch (error) {
    console.error("\n❌ ERRORE:", error.message);
    console.error("\n🔧 Troubleshooting:");
    console.error("1. Verifica che ChromaDB Docker sia attivo:");
    console.error("   docker ps | grep chroma");
    console.error("\n2. Avvia ChromaDB con:");
    console.error("   docker-compose up -d");
    console.error("   oppure");
    console.error("   docker run -d -p 8000:8000 -v $(pwd)/chroma_data:/chroma/chroma chromadb/chroma:latest");
    console.error("\n3. Testa la connessione:");
    console.error("   curl http://localhost:8000/api/v1/heartbeat");
  }
}

ingestFiles().catch(console.error);
