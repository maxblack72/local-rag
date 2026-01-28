import { ChromaClient } from "chromadb";

async function testChroma() {
  console.log("🔍 Testing ChromaDB connection...\n");
  
  try {
    const client = new ChromaClient({ path: "http://localhost:8000" });
    
    // 1. Heartbeat
    console.log("1️⃣ Testing heartbeat...");
    const heartbeat = await client.heartbeat();
    console.log("   ✅ Heartbeat:", heartbeat);
    
    // 2. Version
    console.log("\n2️⃣ Checking version...");
    const version = await client.version();
    console.log("   ✅ Version:", version);
    
    // 3. List collections
    console.log("\n3️⃣ Listing collections...");
    const collections = await client.listCollections();
    console.log("   ✅ Collections found:", collections.length);
    
    if (collections.length > 0) {
      collections.forEach(c => {
        console.log(`      - ${c.name}`);
      });
    }
    
    // 4. Count documents in 'docs' collection
    try {
      const docsCollection = await client.getCollection({ name: "docs" });
      const count = await docsCollection.count();
      console.log("\n4️⃣ Documents in 'docs' collection:", count);
    } catch (e) {
      console.log("\n4️⃣ Collection 'docs' not found (run ingest first)");
    }
    
    console.log("\n✅ ChromaDB is working correctly!");
    
  } catch (error) {
    console.error("\n❌ ERROR:", error.message);
    console.error("\n🔧 Make sure ChromaDB is running:");
    console.error("   docker-compose up -d");
    console.error("   OR");
    console.error("   docker run -d -p 8000:8000 chromadb/chroma:latest");
  }
}

testChroma();