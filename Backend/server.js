import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import fetch from "node-fetch";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5003;

app.use(cors());
app.use(bodyParser.json());

app.get("/", (req, res) => {
  res.send("✅ Gemini backend is running!");
});

app.post("/api/chat/analyze", async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: "Missing text" });

    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    if (!GEMINI_API_KEY)
      return res.status(500).json({ error: "Gemini API key not set" });

    const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`;

    const prompt = `
    You are a warm, friendly, and engaging AI chatbot.
    Your goal is to make the conversation feel natural and human-like — not robotic.
    Use a casual, kind tone, and write responses that feel personal and slightly longer (2–3 sentences).
    Keep it simple, natural, and empathetic.
    Show emotion in your responses — e.g., enthusiasm, empathy, or humor — but stay natural.
    User message: "${text}"
   `;


    const geminiResponse = await fetch(GEMINI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    const data = await geminiResponse.json();
    let rawOutput = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";

    // 🧹 Clean everything possible
    // Extract "reply": "..." if it exists
    const match = rawOutput.match(/"reply"\s*:\s*"([^"]+)"/);
    let cleanReply = match ? match[1] : rawOutput;

    // Strip all unwanted wrappers and garbage
    cleanReply = cleanReply
      .replace(/```json|```/gi, "")
      .replace(/{|}|"|\\n|json|reply|emotion|text|:|,/gi, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleanReply) cleanReply = "I'm here!";

    res.type("text/plain").send(cleanReply);
  } catch (err) {
    console.error("❌ Backend error:", err.message);
    res.status(500).json({ error: "Failed to analyze emotion" });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Gemini backend running at http://localhost:${PORT}`);
});