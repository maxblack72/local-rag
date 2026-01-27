import { ChromaClient } from "chromadb";
import { embed } from "./embed.js";

const chroma = new ChromaClient({ path: "http://localhost:8000" });
const collection = await chroma.getCollection({ name: "docs" });

export async function retrieve(question, topK = 3) {
  const vector = await embed(question);
  const results = await collection.query({
    queryEmbeddings: [vector],
    nResults: topK,
  });

  return results.flatMap((r) =>
    r.documents.map((doc, i) => ({
      text: doc,
      file: r.metadatas[i].file,
    }))
  );
}
