import fetch from "node-fetch";

const GEMINI_API_KEY = "AIzaSyAHHCoiyu7Bdu0lhHgVwgl4ly-0Wuhjkrs"; // or from process.env

async function testGemini() {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`;
  const prompt = "Say hello in a friendly way";

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      }),
    });

    const data = await response.json();
    console.log("Gemini response:", JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("❌ Gemini request failed:", err.message);
  }
}

testGemini();