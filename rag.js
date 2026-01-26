import fs from "fs";
import { embed } from "./embed.js";

const { docs, vectors } = JSON.parse(
  fs.readFileSync("store/vectors.json")
);

function cosine(a, b) {
  return a.reduce((s, v, i) => s + v * b[i], 0);
}

export async function retrieve(query, k = 4) {
  const q = await embed(query);

  return vectors
    .map((v, i) => ({ score: cosine(q, v), doc: docs[i] }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map(r => r.doc);
}
