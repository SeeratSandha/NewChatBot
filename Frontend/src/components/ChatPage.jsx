import { useState, useRef, useEffect } from "react";
import StarryMilkyWayBackground from "./StarryMilkyWayBackground";

const greetings = [
  "Hello there 👋",
  "How’s your day going?",
  "Ready to chat? 🚀",
  "What’s up, friend? ✨",
  "Tell me something cool 💡"
];

export default function ChatPage() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    { from: "bot", text: "Hello! Type a message to begin.", emotion: "Neutral" }
  ]);
  const [currentEmotion, setCurrentEmotion] = useState("Neutral");
  const [headerMsg] = useState(() => greetings[Math.floor(Math.random() * greetings.length)]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    if (!input.trim()) return;
  
    const userMsg = { from: "you", text: input };
    setMessages(prev => [...prev, userMsg]);
  
    try {
      const response = await fetch("http://localhost:5003/api/chat/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input })
      });
  
      if (!response.ok) throw new Error("Backend not reachable");
  
      // const data = await response.json();
     //  const botReply = { from: "bot", text: data.text};
     const replyText = await response.text(); // backend sends plain text
    const botReply = { from: "bot", text: replyText.trim() };
    setMessages(prev => [...prev, botReply]);

      setInput("");
      // setCurrentEmotion(data.emotion || "Neutral");  // ✅ fixed
    } catch (err) {
      console.error("Error contacting backend:", err);
      setMessages(prev => [
        ...prev,
        { from: "bot", text: "⚠️ Backend not reachable", emotion: "Neutral" }
      ]);
    }
  }

  return (
    <div className="chat-layout">
      <StarryMilkyWayBackground />

      {/* Left Records Pane */}
      <aside className="left-pane">
        <h2>Records</h2>
        <ul>
          <li>Session 1</li>
          <li>Session 2</li>
          <li>Session 3</li>
        </ul>
      </aside>

      {/* Chat Pane */}
      <main className="chat-pane">
        {/* Friendly Header */}
        <div className="chat-greeting">
          <h1 className="friendly-header">{headerMsg}</h1>
        </div>

        {/* Messages */}
        <div className="messages">
         {messages.map((m, i) => (
         <div key={i} className={`msg ${m.from}`}>
           {m.text.trim()} {/* trim() removes extra spaces/newlines */}
         </div>
        ))}
         <div ref={messagesEndRef}></div>
         </div>

        {/* Composer */}
        <div className="composer">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && send()}
            placeholder="Type a message..."
          />
          <button onClick={send}>Send</button>
        </div>
      </main>
    </div>
  );
}