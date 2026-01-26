import OpenAI from "openai";

export const client = new OpenAI({
  baseURL: "http://127.0.0.1:1234/v1",
  apiKey: "lm-studio"
});

export async function askLLM(messages) {
  const res = await client.chat.completions.create({
    model: "qwen2.5-coder-3b-instruct",
    temperature: 0.2,
    messages
  });

  return res.choices[0].message.content;
}
