import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fetch from "node-fetch";
import multer from "multer";
import fs from "fs";
import FormData from "form-data";
import sessionRoutes from "./routes/sessionRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import { classifySentiment, isSvmReady } from "./svm/svmClassifier.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5003;
const upload = multer({ dest: "uploads/" });

app.use(cors({
  origin: "http://localhost:5173",
  methods: ["GET", "POST", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json({ limit: "5mb" })); // avatar uploads are small data URLs, but give them headroom

app.use("/api/sessions", sessionRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/user", userRoutes);

const EMOTIONS = ["joy", "sadness", "anger", "fear", "surprise", "disgust", "neutral"];
const GROQ_MODEL = "llama-3.3-70b-versatile";
const OLLAMA_MODEL = "llama3.2:3b";

// Stage 1 of the pipeline: the SVM's sentiment label, passed to the LLM as a
// hint (not a fact) so the model can override it when the message clearly
// says otherwise. Omitted entirely in baseline (LLM-only) mode.
function sentimentHint(sentiment) {
  if (!sentiment) return "";
  return `
A sentiment classifier (a Support Vector Machine) analyzed this message before you.
Detected sentiment: ${sentiment.label} (decision score ${sentiment.score}; scores near 0 mean low confidence).
Treat this label as a hint, not a certainty. If the message clearly expresses a different tone, follow the message.
Match your tone to the user's: acknowledge difficult feelings before offering help, and share in positive news.
`;
}

function buildChatPrompt(text, sentiment = null) {
  return `You are Nexi, a warm, emotionally intelligent AI companion having a natural conversation.
If the user may be in danger or thinking about harming themselves, gently encourage them to contact a crisis line (such as 988 in the US) or a trusted person.

User message: "${text}"
${sentimentHint(sentiment)}
Do all of the following and return them together as one JSON object:
1. "emotion": classify the user's emotional tone as exactly one word from: ${EMOTIONS.join(", ")}.
2. "reply": respond naturally and warmly in 2-3 sentences, taking that tone into account. Never claim to be a licensed therapist or medical professional.
3. "followUp": a short clarifying multiple-choice question with 3-4 concise, mutually distinct options, as {"question": "string", "options": ["string","string","string"]}, in either of these cases — otherwise null:
   - the user directly asks you to ask them something, give them options, or quiz them (e.g. "ask me a question", "give me some options", "ask me MCQ"): you MUST populate this, never return null here.
   - the message is vague or would benefit from a bit more detail to help well (e.g. a health complaint, a problem, or a decision they're weighing).
4. "searchQuery": if answering well would genuinely benefit from real, current information from the web (e.g. shopping for a product, comparing options, looking something up), a short focused search query string. Only when genuinely useful, not for every message. Otherwise null.
5. "scores": rate your own reply from 0-100 on each of accuracy, clarity, completeness, relevance, plus an overall total.

Return ONLY valid JSON, no markdown, no explanation, in this exact shape:
{"emotion": "string", "reply": "string", "followUp": {"question": "string", "options": ["string","string","string"]} or null, "searchQuery": "string" or null, "scores": {"accuracy": 0-100, "clarity": 0-100, "completeness": 0-100, "relevance": 0-100, "total": 0-100}}`;
}

function parseChatJson(raw) {
  const clean = raw.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(clean);
  return {
    emotion: EMOTIONS.includes(parsed.emotion) ? parsed.emotion : "neutral",
    reply: parsed.reply || null,
    followUp: parsed.followUp || null,
    searchQuery: parsed.searchQuery || null,
    scores: parsed.scores || null,
  };
}

// ----------------------
// 🔹 Groq Generation — emotion, reply, optional clarifying multiple-choice
// follow-up, optional web search query, and self-scoring, all in ONE call.
// Groq's free tier has far higher limits than Gemini's free tier (which
// caps at 20 requests/day for this app's model), so this is the primary
// chat engine now — one combined call also keeps usage efficient.
// ----------------------
async function callGroqAll(text, sentiment = null) {
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: buildChatPrompt(text, sentiment) }],
      }),
    });
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content?.trim();
    if (!raw) { console.log("⚠️ Groq raw response:", JSON.stringify(data)); throw new Error("empty response"); }
    return parseChatJson(raw);
  } catch (err) {
    console.log("⚠️ Groq error:", err.message);
    return { emotion: "neutral", reply: null, followUp: null, searchQuery: null, scores: null };
  }
}

// ----------------------
// 🔹 Local fallback (Ollama) — used automatically whenever Groq fails, for
// any reason: no/invalid key, quota exhausted, network error. Runs entirely
// on this machine, so it never runs out of "tokens" or needs a key. Small
// local models are less reliable at strict JSON, so if parsing fails we
// just use the raw text as the reply instead of failing the whole message.
// ----------------------
async function callOllamaAll(text, sentiment = null) {
  try {
    const res = await fetch("http://localhost:11434/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: buildChatPrompt(text, sentiment) }],
      }),
    });
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content?.trim();
    if (!raw) { console.log("⚠️ Ollama raw response:", JSON.stringify(data)); throw new Error("empty response"); }
    try {
      return parseChatJson(raw);
    } catch {
      // Small local models don't always follow strict JSON — fall back to plain text.
      return { emotion: "neutral", reply: raw, followUp: null, searchQuery: null, scores: null };
    }
  } catch (err) {
    console.log("⚠️ Ollama error:", err.message);
    return { emotion: "neutral", reply: null, followUp: null, searchQuery: null, scores: null };
  }
}

// ----------------------
// 🔹 Chat title generation — short AI summary of the opening message, same
// idea as ChatGPT/Gemini auto-titling. Only called once, on a session's
// first message. Falls back to plain truncation if both engines fail.
// ----------------------
function cleanTitle(raw) {
  return raw.replace(/^["']|["']$/g, "").replace(/[.!?]+$/, "").trim().slice(0, 60);
}

async function generateTitle(text) {
  const prompt = `Summarize this message into a short chat title (3-6 words, no quotes, no trailing punctuation):\n\n"${text}"`;
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model: GROQ_MODEL, messages: [{ role: "user", content: prompt }] }),
    });
    const data = await res.json();
    const title = data?.choices?.[0]?.message?.content?.trim();
    if (title) return cleanTitle(title);
  } catch (err) {
    console.log("⚠️ Groq title generation error:", err.message);
  }

  try {
    const res = await fetch("http://localhost:11434/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: OLLAMA_MODEL, messages: [{ role: "user", content: prompt }] }),
    });
    const data = await res.json();
    const title = data?.choices?.[0]?.message?.content?.trim();
    if (title) return cleanTitle(title);
  } catch (err) {
    console.log("⚠️ Ollama title generation error:", err.message);
  }

  return text.slice(0, 60);
}

// ----------------------
// 🔹 Web Search (Serper.dev) — real links for shopping/reference suggestions
// ----------------------
async function webSearch(query) {
  if (!process.env.SERPER_API_KEY) {
    console.log("⚠️ Web search skipped — SERPER_API_KEY not set");
    return [];
  }
  try {
    const res = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: {
        "X-API-KEY": process.env.SERPER_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ q: query, num: 4 }),
    });
    const data = await res.json();
    const results = [...(data.shopping || []), ...(data.organic || [])].slice(0, 4);
    return results.map((r) => ({
      title: r.title || r.source || "Result",
      link: r.link || r.productLink || "",
      snippet: r.snippet || r.source || "",
    })).filter((r) => r.link);
  } catch (err) {
    console.log("⚠️ Web search error:", err.message);
    return [];
  }
}

// ----------------------
// 🔹 MAIN ROUTE
// ----------------------
app.post("/api/chat", async (req, res) => {
  try {
    // baseline: true skips the SVM so the LLM-only pipeline can be compared (RQ3).
    const { text, needsTitle, baseline = false } = req.body;
    console.log("📩 Incoming:", text);

    if (!text) return res.status(400).json({ error: "Missing text" });

    // 1️⃣ SVM sentiment detection (runs locally, in-process)
    let sentiment = null;
    let svmMs = null;
    if (!baseline && isSvmReady()) {
      const t0 = process.hrtime.bigint();
      sentiment = classifySentiment(text);
      svmMs = Number(process.hrtime.bigint() - t0) / 1e6;
      console.log(`🧠 SVM: ${sentiment.label} (score ${sentiment.score}, ${svmMs.toFixed(2)} ms)`);
    }
    const pipeline = sentiment ? "svm+llm" : "llm-only";

    // 2️⃣ LLM response generation, with the SVM label as a hint
    let engine = "groq";
    let result = await callGroqAll(text, sentiment);

    if (!result.reply) {
      console.log("↩️ Groq unavailable — falling back to local Ollama model");
      engine = "ollama";
      result = await callOllamaAll(text, sentiment);
    }

    const { emotion, reply, followUp, searchQuery, scores } = result;
    console.log(`💙 Emotion: ${emotion} (${engine})`, "📊 Scores:", scores);

    if (!reply) {
      return res.json({
        reply: "I couldn't generate a response. Please try again.",
        emotion,
        scores: null,
        followUp: null,
        references: null,
        title: null,
      });
    }

    let references = null;
    if (searchQuery) {
      console.log("🔎 Searching:", searchQuery);
      references = await webSearch(searchQuery);
    }

    let title = null;
    if (needsTitle) {
      title = await generateTitle(text);
      console.log("📝 Generated title:", title);
    }

    return res.json({ reply, emotion, mode: engine, pipeline, sentiment, svmMs, scores, followUp, references, title });

  } catch (err) {
    console.error("❌ ERROR:", err);
    return res.json({
      reply: "Something went wrong.",
      emotion: "neutral",
      scores: null,
      followUp: null,
      references: null,
    });
  }
});

// ----------------------
// 🔹 TEXT TO SPEECH (TTS) ROUTE
// ----------------------
app.post("/api/tts", async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: "Missing text parameter" });

    // Clean up text by removing emojis to ensure fluent speech synthesis output
    const cleanText = text.replace(/[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDC00-\uDFFF]/g, "");

    // Using Google Cloud TTS endpoint to fetch rich Neural Voice signatures
    const googleTtsUrl = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${process.env.GEMINI_API_KEY}`;

    const ttsResponse = await fetch(googleTtsUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        input: { text: cleanText },
        voice: { 
          languageCode: "en-US", 
          name: "en-US-Journey-F" // Natural, humanlike "Assistant" signature voice model
        },
        audioConfig: { audioEncoding: "MP3" }
      })
    });

    const audioData = await ttsResponse.json();

    if (!audioData.audioContent) {
      throw new Error(audioData.error?.message || "Voice conversion failed.");
    }

    // Convert base64 payload into a binary stream buffer for delivery
    const audioBuffer = Buffer.from(audioData.audioContent, "base64");

    res.set({
      "Content-Type": "audio/mpeg",
      "Content-Length": audioBuffer.length,
    });

    return res.send(audioBuffer);

  } catch (error) {
    console.error("⚠️ Neural Assistant Audio Pipeline Failed:", error.message);
    return res.status(500).json({ error: "Voice processing failed" });
  }
});

// ----------------------
// 🔹 VOICE TRANSCRIPTION ROUTE (Groq Whisper — same reasoning as chat: keeps
// this off Gemini's free-tier quota)
// ----------------------
app.post("/api/voice", upload.single("audio"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ text: "" });

    const filepath = req.file.path;

    const form = new FormData();
    form.append("file", fs.createReadStream(filepath), {
      filename: "recording.webm",
      contentType: req.file.mimetype || "audio/webm",
    });
    form.append("model", "whisper-large-v3");

    const resGroq = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        ...form.getHeaders(),
      },
      body: form,
    });

    const data = await resGroq.json();
    const transcript = data?.text?.trim() || "";

    // Safely remove temp system upload allocations
    fs.unlinkSync(filepath);

    return res.json({ text: transcript });
  } catch (err) {
    console.error("⚠️ Voice transcription failed:", err.message);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    return res.status(500).json({ text: "" });
  }
});

// ----------------------
// 🔹 CONTACT FORM ROUTE — sends a real email via Resend
// ----------------------
const CONTACT_RECIPIENT = "jugnikaur1111@gmail.com";

app.post("/api/contact", async (req, res) => {
  try {
    const { firstName, lastName, email, message } = req.body || {};
    if (!firstName || !lastName || !email) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    if (!process.env.RESEND_API_KEY) {
      console.log("⚠️ Contact email skipped — RESEND_API_KEY not set");
      return res.status(503).json({ error: "Email sending isn't configured yet" });
    }

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Nexi Contact Form <onboarding@resend.dev>",
        to: [CONTACT_RECIPIENT],
        reply_to: email,
        subject: `New contact form message from ${firstName} ${lastName}`,
        text: `From: ${firstName} ${lastName} <${email}>\n\n${message || "(no message)"}`,
      }),
    });

    if (!resendRes.ok) {
      const errBody = await resendRes.text();
      console.error("⚠️ Resend error:", errBody);
      return res.status(502).json({ error: "Could not send email" });
    }

    return res.json({ ok: true });
  } catch (err) {
    console.error("⚠️ Contact form error:", err.message);
    return res.status(500).json({ error: "Could not send email" });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});