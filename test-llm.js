import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "http://127.0.0.1:1234/v1",
  apiKey: "lm-studio"
});

const res = await client.chat.completions.create({
  model: "qwen2.5-coder-3b-instruct",
  messages: [
    { role: "user", content: "Say OK" }
  ]
});

console.log(res.choices[0].message.content);
