export const analyzeEmotion = (req, res) => {
    const { text } = req.body;
    const t = text.toLowerCase();
  
    let emotion = "Neutral";
    if (t.includes("happy") || t.includes("love") || t.includes("win")) emotion = "Joy";
    else if (t.includes("sad") || t.includes("down")) emotion = "Sadness";
    else if (t.includes("angry") || t.includes("mad")) emotion = "Anger";
    else if (t.includes("scared") || t.includes("nervous")) emotion = "Fear";
  
    res.json({ emotion });
  };