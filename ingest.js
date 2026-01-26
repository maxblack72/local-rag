import fs from "fs";
import { embed } from "./embed.js";

const docs = [];
const vectors = [];

for (const file of fs.readdirSync("data/uploads")) {
  const text = fs.readFileSync(`data/uploads/${file}`, "utf8");
  docs.push(text);
  vectors.push(await embed(text));
}

fs.writeFileSync("store/vectors.json", JSON.stringify({ docs, vectors }));
