import fetch from "node-fetch";

// Local SVM simulation (replace with real SVM later)
function localSVM(text) {
  const t = text.toLowerCase();
  let emotion = "Neutral";

  if (t.includes("happy") || t.includes("love") || t.includes("win")) emotion = "Joy";
  else if (t.includes("sad") || t.includes("down")) emotion = "Sadness";
  else if (t.includes("angry") || t.includes("mad")) emotion = "Anger";
  else if (t.includes("scared") || t.includes("nervous")) emotion = "Fear";

  // Determine if this is “simple” enough for SVM to answer directly
  const simpleQuery = ["hello", "hi", "how are you", "good morning", "good night"].some(w => t.includes(w));

  const reply = simpleQuery ? `Hello! How can I help you today?` : null;

  return { reply, emotion, mode: "Local" };
}

// Gemini API call
async function geminiResponse(text, emotion) {
  try {
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`;

    const prompt = `
      You are a warm, friendly, and engaging AI chatbot.
      User emotion: ${emotion}
      User message: "${text}"
      Respond naturally according to the user's emotion.
    `;

    const response = await fetch(GEMINI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });

    const data = await response.json();
    console.log("🌟 GEMINI RAW RESPONSE:", JSON.stringify(data, null, 2));

    const textResponse = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "I'm here!";
    return { reply: textResponse, emotion, mode: "Gemini" };
  } catch (err) {
    console.error("❌ Gemini API error:", err.message);
    return { reply: "I'm here!", emotion, mode: "Local" };
  }
}

// Main handler
export const analyzeEmotion = async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: "Missing text" });

  // 1️⃣ Check SVM first
  const local = localSVM(text);

  // 2️⃣ If SVM can give a simple reply, return it
  if (local.reply) {
    return res.json(local);
  }

  // 3️⃣ Otherwise, use Gemini with SVM emotion
  const gemini = await geminiResponse(text, local.emotion);
  res.json(gemini);
};