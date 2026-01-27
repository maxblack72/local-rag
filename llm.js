// llm.js
import OpenAI from "openai";

export const client = new OpenAI({
  baseURL: "http://127.0.0.1:1234/v1", // LM Studio local
  apiKey: "lm-studio"
});

export async function askLLM(messages) {
  const res = await client.chat.completions.create({
    model: "qwen2.5-coder-3b-instruct", // replace with your model ID
    temperature: 0.2,
    messages
  });
  return res.choices[0].message.content;
}


