// src/components/ChatPage.jsx
import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import { onAuthStateChanged } from "firebase/auth";
import { startSession, logSessionEvent, endSession, listSessions, getSessionMessages, updateSession, deleteSession } from "../api/session";
import { STICKERS, stickerById } from "./stickers";
import ProfileMenu from "./ProfileMenu";
import "../styles/ChatPage.css";

const ASSISTANT_NAME = "Nexi";
const MODEL_KEY = "gemini";

const LABELS = [
  { name: "Sage", color: "#7A8D76" },
  { name: "Terracotta", color: "#C97B63" },
  { name: "Sand", color: "#D6A24A" },
  { name: "Slate", color: "#6E7F94" },
  { name: "Plum", color: "#A97CA5" },
];

export default function ChatPage() {
  const navigate       = useNavigate();

  const [messages,      setMessages]      = useState([]);
  const [input,         setInput]         = useState("");
  const [recording,     setRecording]     = useState(false);
  
  // Orb status states: "idle" | "listening" | "thinking" | "speaking"
  const [orbStatus,     setOrbStatus]     = useState("idle");
  const [isVoiceMode,   setIsVoiceMode]   = useState(false);
  const [typewrittenText, setTypewrittenText] = useState("");
  
  const [scores,        setScores]        = useState(null);
  const [loading,       setLoading]       = useState(false);
  const [sidebarOpen,   setSidebarOpen]   = useState(true);
  const [sessions,        setSessions]        = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [openMenuId,      setOpenMenuId]      = useState(null);
  const [menuPos,         setMenuPos]         = useState(null);
  const [renamingId,      setRenamingId]      = useState(null);
  const [renameValue,     setRenameValue]     = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const messagesEndRef = useRef(null);

  // References to keep data safe from stale closure loops
  const inputRef = useRef("");
  const latestReplyRef = useRef("");
  const latestFollowUpRef = useRef(null);
  const latestReferencesRef = useRef(null);

  // Audio context graphs and frame tickers
  const audioCtxRef    = useRef(null);
  const analyserRef    = useRef(null);
  const animationRef   = useRef(null);
  const currentSourceRef = useRef(null);
  const typewriterIntervalRef = useRef(null);

  // Mic capture -> backend transcription (real listening, not browser STT)
  const mediaRecorderRef = useRef(null);
  const audioChunksRef    = useRef([]);
  const micStreamRef      = useRef(null);

  // Backend session tracking (for the "session behavior over time" analytics)
  const sessionIdRef = useRef(null);

  // Sync state cleanly with reference pointer to maintain data accuracy during onend events
  useEffect(() => {
    inputRef.current = input;
  }, [input]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Close the session's "⋮" menu when clicking anywhere outside of it.
  useEffect(() => {
    if (!openMenuId) return;
    const closeMenu = (e) => {
      if (!e.target.closest(".cp-session-menu, .cp-session-menu-btn")) setOpenMenuId(null);
    };
    document.addEventListener("mousedown", closeMenu);
    return () => document.removeEventListener("mousedown", closeMenu);
  }, [openMenuId]);

  useEffect(() => {
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (audioCtxRef.current) audioCtxRef.current.close();
      if (typewriterIntervalRef.current) clearInterval(typewriterIntervalRef.current);
    };
  }, []);

  // Reopens a past session's conversation, same idea as clicking a chat in ChatGPT/Gemini's history.
  const loadSession = async (id) => {
    if (id === activeSessionId) return;
    const data = await getSessionMessages(id);
    if (!data) return;
    setMessages(data.messages || []);
    setScores(null);
    setIsVoiceMode(false);
    sessionIdRef.current = id;
    setActiveSessionId(id);
  };

  // On login, resume the most recent session instead of silently starting a
  // new one — a session is only ever created by sending a message or by the
  // "New chat" button, never automatically just from visiting the page.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        listSessions().then(list => {
          setSessions(list);
          if (list.length > 0) loadSession(list[0].id);
        });
      }
    });
    return () => {
      unsubscribe();
      if (sessionIdRef.current) endSession(sessionIdRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Starts a brand-new chat, same idea as the "New chat" button in ChatGPT/Gemini.
  const startNewChat = async () => {
    if (sessionIdRef.current) await endSession(sessionIdRef.current);
    setMessages([]);
    setScores(null);
    setIsVoiceMode(false);
    sessionIdRef.current = null;
    setActiveSessionId(null);
  };

  // Opens the rename input for a session, pre-filled with its current title.
  const startRename = (session) => {
    setOpenMenuId(null);
    setRenamingId(session.id);
    setRenameValue(session.title);
  };

  const commitRename = async (id) => {
    const title = renameValue.trim();
    setRenamingId(null);
    if (!title) return;
    const prevSessions = sessions;
    setSessions(prev => prev.map(s => (s.id === id ? { ...s, title } : s)));
    const ok = await updateSession(id, { title });
    if (!ok) {
      setSessions(prevSessions);
      alert("Couldn't save the new name. Check your connection and try again.");
    }
  };

  const handleDeleteSession = (id) => {
    setOpenMenuId(null);
    setConfirmDeleteId(id);
  };

  // Native window.confirm() is silently blocked (returns false immediately,
  // no dialog shown) in some sandboxed/embedded browser contexts, which made
  // delete look like it did nothing — so this uses an in-app dialog instead.
  const confirmDelete = async () => {
    const id = confirmDeleteId;
    setConfirmDeleteId(null);
    const prevSessions = sessions;
    setSessions(prev => prev.filter(s => s.id !== id));
    const ok = await deleteSession(id);
    if (!ok) {
      setSessions(prevSessions);
      alert("Couldn't delete this chat. Check your connection and try again.");
      return;
    }
    if (id === activeSessionId) startNewChat();
  };

  const handleSetLabel = async (id, label) => {
    setOpenMenuId(null);
    const prevSessions = sessions;
    setSessions(prev => prev.map(s => (s.id === id ? { ...s, label: label?.name || null, labelColor: label?.color || null } : s)));
    const ok = await updateSession(id, { label: label?.name || null, labelColor: label?.color || null });
    if (!ok) {
      setSessions(prevSessions);
      alert("Couldn't save the label. Check your connection and try again.");
    }
  };

  const handleSetSticker = async (id, stickerId) => {
    setOpenMenuId(null);
    const prevSessions = sessions;
    setSessions(prev => prev.map(s => (s.id === id ? { ...s, sticker: stickerId } : s)));
    const ok = await updateSession(id, { sticker: stickerId });
    if (!ok) {
      setSessions(prevSessions);
      alert("Couldn't save the sticker. Check your connection and try again.");
    }
  };

  // Opens the "⋮" menu, positioning it (fixed, not clipped by the scrolling
  // session list) so it always fits on screen — flips upward near the bottom
  // edge and never runs off the right edge.
  const toggleSessionMenu = (e, id) => {
    e.stopPropagation();
    if (openMenuId === id) { setOpenMenuId(null); return; }

    const rect = e.currentTarget.getBoundingClientRect();
    const menuWidth = 200;
    const menuHeight = 150;
    const openUp = rect.bottom + menuHeight > window.innerHeight;

    setMenuPos({
      top: openUp ? rect.top - menuHeight - 4 : rect.bottom + 4,
      left: Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8),
    });
    setOpenMenuId(id);
  };

  // Sends recorded audio to the backend for transcription (real listening, not browser STT)
  const transcribeAudio = async (audioBlob) => {
    const formData = new FormData();
    formData.append("audio", audioBlob, "recording.webm");

    const res = await fetch("http://localhost:5003/api/voice", {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    return data.text || "";
  };

  const startRecording = async () => {
    if (currentSourceRef.current) {
      try { currentSourceRef.current.stop(); } catch (e) {}
    }
    setInput("");
    inputRef.current = "";
    setTypewrittenText("");
    setIsVoiceMode(true);
    setOrbStatus("listening");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        micStreamRef.current?.getTracks().forEach(track => track.stop());
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });

        if (audioBlob.size === 0) {
          setOrbStatus("idle");
          setIsVoiceMode(false);
          return;
        }

        setOrbStatus("thinking");
        try {
          const transcript = await transcribeAudio(audioBlob);
          if (!transcript.trim()) {
            setOrbStatus("idle");
            setIsVoiceMode(false);
            return;
          }
          inputRef.current = transcript;
          setInput(transcript);
          triggerSendMessage(true);
        } catch (err) {
          console.error("Transcription failed:", err);
          setOrbStatus("idle");
          setIsVoiceMode(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch (e) {
      console.error("Microphone access error: ", e);
      setOrbStatus("idle");
      setIsVoiceMode(false);
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  // Run dynamic text calculation step metrics
  const runTypewriterEffect = (fullText, durationMs) => {
    if (typewriterIntervalRef.current) clearInterval(typewriterIntervalRef.current);
    
    let currentIdx = 0;
    setTypewrittenText("");
    
    const totalChars = fullText.length;
    // Calculate typing speed intervals perfectly proportional to actual audio duration
    const intervalTime = totalChars > 0 ? Math.max(10, durationMs / totalChars) : 30;

    typewriterIntervalRef.current = setInterval(() => {
      if (currentIdx < fullText.length) {
        setTypewrittenText(prev => prev + fullText.charAt(currentIdx));
        currentIdx++;
      } else {
        clearInterval(typewriterIntervalRef.current);
      }
    }, intervalTime);
  };

  // Upgraded Audio Handler: Audio Context decoder graph stream engine
  const speakBotResponse = async (textToSpeak) => {
    try {
      const response = await fetch("http://localhost:5003/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToSpeak }),
      });

      if (!response.ok) throw new Error("Neural TTS Engine failed");
      
      const audioBlob = await response.blob();
      const arrayBuffer = await audioBlob.arrayBuffer();

      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
        analyserRef.current = audioCtxRef.current.createAnalyser();
        analyserRef.current.fftSize = 64; 
      }

      const audioCtx = audioCtxRef.current;
      const analyser = analyserRef.current;
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      
      const source = audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      currentSourceRef.current = source;

      source.connect(analyser);
      analyser.connect(audioCtx.destination);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateFrequencies = () => {
        if (!analyserRef.current || audioCtx.state === "closed") return;
        analyser.getByteFrequencyData(dataArray);
        let total = 0;
        for (let i = 0; i < bufferLength; i++) { total += dataArray[i]; }
        const average = total / bufferLength;
        const targetScale = 1 + (average / 110); 
        document.documentElement.style.setProperty("--volume-scale", targetScale.toString());
        animationRef.current = requestAnimationFrame(updateFrequencies);
      };

      setOrbStatus("speaking");
      if (audioCtx.state === "suspended") await audioCtx.resume();
      
      source.start(0);
      updateFrequencies();

      // Trigger text animation directly tracked against binary audio track time lengths
      runTypewriterEffect(textToSpeak, audioBuffer.duration * 1000);

      source.onended = () => {
        setOrbStatus("idle");
        setIsVoiceMode(false); 
        document.documentElement.style.setProperty("--volume-scale", "1");
        if (animationRef.current) cancelAnimationFrame(animationRef.current);
        if (typewriterIntervalRef.current) clearInterval(typewriterIntervalRef.current);
        
        // Save text response block directly down historical message bubble components upon audio completion
        setMessages(prev => [...prev, {
          from: "bot",
          text: latestReplyRef.current,
          followUp: latestFollowUpRef.current,
          references: latestReferencesRef.current,
        }]);
        setTypewrittenText("");
      };

    } catch (error) {
      console.error("Could not run neural assistant audio stream:", error);
      setOrbStatus("idle");
      setIsVoiceMode(false);
      setMessages(prev => [...prev, { from: "bot", text: textToSpeak }]);
    }
  };

  // Main input text sending gateway processing block
  const triggerSendMessage = async (forcedVoiceMode = false, directText = null) => {
    // Read directly from the reference wrapper to avoid stale state context block limits
    const textToSend = directText ? directText.trim() : (forcedVoiceMode ? inputRef.current.trim() : input.trim());
    if (!textToSend) return;

    // A session only ever gets created here, on the first real message —
    // never automatically just from opening the page.
    if (!sessionIdRef.current) {
      const id = await startSession(MODEL_KEY);
      sessionIdRef.current = id;
      setActiveSessionId(id);
    }

    const useVoice = forcedVoiceMode || isVoiceMode;

    setMessages(prev => [...prev, { from: "you", text: textToSend }]);
    setInput("");
    inputRef.current = "";
    setLoading(true);
    setScores(null);
    if (useVoice) setOrbStatus("thinking");

    const isFirstMessage = messages.length === 0;

    try {
      const res  = await fetch("http://localhost:5003/api/chat", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToSend, model: MODEL_KEY, needsTitle: isFirstMessage }),
      });
      const data = await res.json();

      latestReplyRef.current = data.reply;
      latestFollowUpRef.current = data.followUp || null;
      latestReferencesRef.current = data.references || null;
      if (data.scores) setScores(data.scores);

      logSessionEvent(sessionIdRef.current, {
        userText: textToSend,
        botText: data.reply,
        emotion: data.emotion,
        scores: data.scores,
        model: MODEL_KEY,
        title: data.title || null,
        svmLabel: data.sentiment?.label ?? null,
        svmScore: data.sentiment?.score ?? null,
        engine: data.mode || null,
        pipeline: data.pipeline || null,
      }).then(() => {
        // First exchange sets the session's title — refresh the sidebar list to show it.
        if (isFirstMessage) listSessions().then(setSessions);
      });

      if (useVoice) {
        // Voice Mode: Synthesize Google Cloud TTS binary buffers
        await speakBotResponse(data.reply);
      } else {
        // Text Mode: Push data straight to interface layouts instantly
        setMessages(prev => [...prev, {
          from: "bot",
          text: data.reply,
          followUp: data.followUp || null,
          references: data.references || null,
        }]);
        setOrbStatus("idle");
      }
    } catch (err) {
      console.error("Transmission failed: ", err);
      setOrbStatus("idle");
      setIsVoiceMode(false);
      setMessages(prev => [
        ...prev,
        { from: "bot", text: "Backend not reachable. Make sure your server is running." },
      ]);
    }
    setLoading(false);
  };

  // User tapped one of the assistant's clarifying multiple-choice options.
  const handleFollowUpClick = (index, option) => {
    setMessages(prev => prev.map((m, i) => (i === index ? { ...m, followUp: null } : m)));
    triggerSendMessage(false, option);
  };

  const getOrbHeadlineText = () => {
    switch (orbStatus) {
      case "listening": return "Listening...";
      case "thinking":  return "Thinking...";
      case "speaking":  return "Responding...";
      default:          return "Voice Assistant";
    }
  };

  return (
    <div className="cp-page">
      {/* NAVIGATION BAR */}
      <header className="cp-nav glass-panel">
        <div className="cp-nav-left">
          <button className="cp-nav-icon-btn" onClick={() => setSidebarOpen(o => !o)}>☰</button>
          <span className="cp-nav-logo">{ASSISTANT_NAME}</span>
        </div>
        <div className="cp-nav-links">
          <button className="cp-nav-link cp-nav-link--active">Chat</button>
          <button className="cp-nav-link" onClick={() => navigate("/analytics")}>Analytics</button>
          <button className="cp-nav-link" onClick={() => navigate("/games")}>Games</button>
        </div>
        <ProfileMenu
          onLogout={async () => {
            await endSession(sessionIdRef.current);
            sessionIdRef.current = null;
            auth.signOut().then(() => navigate("/login"));
          }}
        />
      </header>

      <div className="cp-body">
        {/* SIDEBAR PANEL */}
        {sidebarOpen && (
          <aside className="cp-sidebar">
            <button className="cp-new-chat-btn" onClick={startNewChat}>+ New chat</button>

            <p className="cp-sidebar-title">Chats</p>
            <div className="cp-session-list">
              {sessions.length === 0 && (
                <p className="cp-session-empty">No past chats yet</p>
              )}
              {sessions.map(s => {
                const sticker = stickerById(s.sticker);
                return (
                  <div key={s.id} className={`cp-session-row ${s.id === activeSessionId ? "cp-session-row--active" : ""}`}>
                    {renamingId === s.id ? (
                      <input
                        className="cp-session-rename-input"
                        autoFocus
                        value={renameValue}
                        onChange={e => setRenameValue(e.target.value)}
                        onBlur={() => commitRename(s.id)}
                        onKeyDown={e => {
                          if (e.key === "Enter") commitRename(s.id);
                          if (e.key === "Escape") setRenamingId(null);
                        }}
                      />
                    ) : (
                      <button
                        className="cp-session-item"
                        onClick={() => loadSession(s.id)}
                        title={s.title}
                      >
                        {sticker && <span className="cp-session-sticker">{sticker.render(16)}</span>}
                        <span className="cp-session-title-text">{s.title}</span>
                        {s.labelColor && (
                          <span className="cp-session-label-dot" style={{ background: s.labelColor }} title={s.label} />
                        )}
                      </button>
                    )}

                    <button
                      className="cp-session-menu-btn"
                      onClick={(e) => toggleSessionMenu(e, s.id)}
                    >
                      ⋮
                    </button>

                    {openMenuId === s.id && menuPos && (
                      <div className="cp-session-menu" style={{ top: menuPos.top, left: menuPos.left }}>
                        <button className="cp-session-menu-item" onClick={() => startRename(s)}>Rename</button>
                        <button
                          className="cp-session-menu-item cp-session-menu-item--danger"
                          onClick={() => handleDeleteSession(s.id)}
                        >
                          Delete
                        </button>

                        <div className="cp-submenu-wrap">
                          <div className="cp-session-menu-item cp-submenu-trigger">Label ›</div>
                          <div className="cp-submenu cp-submenu--swatches">
                            {LABELS.map(l => (
                              <button
                                key={l.name}
                                className={`cp-swatch ${s.label === l.name ? "cp-swatch--active" : ""}`}
                                style={{ background: l.color }}
                                title={l.name}
                                onClick={() => handleSetLabel(s.id, l)}
                              />
                            ))}
                            <button className="cp-swatch cp-swatch--none" title="Clear label" onClick={() => handleSetLabel(s.id, null)}>×</button>
                          </div>
                        </div>

                        <div className="cp-submenu-wrap">
                          <div className="cp-session-menu-item cp-submenu-trigger">Sticker ›</div>
                          <div className="cp-submenu cp-submenu--stickers">
                            {STICKERS.map(st => (
                              <button
                                key={st.id}
                                className={`cp-sticker-btn ${s.sticker === st.id ? "cp-sticker-btn--active" : ""}`}
                                title={st.label}
                                onClick={() => handleSetSticker(s.id, st.id)}
                              >
                                {st.render(18)}
                              </button>
                            ))}
                            <button className="cp-sticker-btn cp-sticker-btn--none" title="Clear sticker" onClick={() => handleSetSticker(s.id, null)}>×</button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

          </aside>
        )}

        {/* INTERACTIVE CHAT INTERFACE */}
        <main className="cp-main">
          <div className="cp-chat-header glass-panel">
            <div className="cp-chat-header-info">
              <span className="cp-chat-title-icon">✧</span>
              <div>
                <h2 className="cp-chat-title">{ASSISTANT_NAME}</h2>
                <p className="cp-chat-sub">Your emotionally intelligent AI companion</p>
              </div>
            </div>
            {scores && (
              <div className="cp-live-score cp-nav-link--active">
                <span className="cp-live-score-label"></span>
                <span className="cp-live-score-value"></span>
              </div>
            )}
          </div>

          <div className="cp-messages">
            {/* The orb only takes over the screen while voice mode is actively engaged */}
            {isVoiceMode ? (
              <div className="cp-empty">
                <div className={`cp-empty-blob ${orbStatus}`} />
                <p className={`cp-empty-title ${orbStatus !== "idle" ? "active-status" : ""}`}>
                  {getOrbHeadlineText()}
                </p>

                {/* Real-time Dynamic text typewriter wrapper display block over orbs */}
                {orbStatus === "speaking" && (
                  <div className="cp-voice-typewriter-container">
                    <p className="cp-voice-typewriter-text">{typewrittenText}<span className="cp-typewriter-cursor">|</span></p>
                  </div>
                )}

                {orbStatus === "listening" && (
                  <div className="cp-voice-live-input-container">
                    <p className="cp-voice-live-input-text">"{input || "Listening to your voice..."}"</p>
                  </div>
                )}
              </div>
            ) : messages.length === 0 ? (
              <div className="cp-bubble-row cp-bubble-row--bot">
                <span className="cp-bubble-avatar">✧</span>
                <div className="cp-bubble-col">
                  <div className="cp-bubble cp-bubble--bot">
                    Hello! I'm here to chat — ask me anything, or tap the mic to talk instead.
                  </div>
                </div>
              </div>
            ) : (
              messages.map((m, i) => (
                <div key={i} className={`cp-bubble-row cp-bubble-row--${m.from}`}>
                  {m.from === "bot" && <span className="cp-bubble-avatar">✧</span>}
                  <div className="cp-bubble-col">
                    <div className={`cp-bubble cp-bubble--${m.from}`}>
                      {m.text}
                    </div>

                    {m.followUp && (
                      <div className="cp-followup">
                        <p className="cp-followup-question">{m.followUp.question}</p>
                        <div className="cp-followup-options">
                          {m.followUp.options.map((opt, oi) => (
                            <button
                              key={oi}
                              className="cp-followup-btn"
                              onClick={() => handleFollowUpClick(i, opt)}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {m.references?.length > 0 && (
                      <div className="cp-references">
                        {m.references.map((r, ri) => (
                          <a
                            key={ri}
                            href={r.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="cp-reference-card"
                          >
                            <span className="cp-reference-title">{r.title}</span>
                            {r.snippet && <span className="cp-reference-snippet">{r.snippet}</span>}
                            <span className="cp-reference-link">{r.link}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {loading && !isVoiceMode && (
              <div className="cp-bubble-row cp-bubble-row--bot">
                <span className="cp-bubble-avatar">✧</span>
                <div className="cp-bubble-col">
                  <div className="cp-bubble cp-bubble--bot">
                    <span className="cp-typing">
                      <span className="cp-typing-dot" />
                      <span className="cp-typing-dot" />
                      <span className="cp-typing-dot" />
                    </span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* INPUT DISPATCH PANEL */}
          <div className="cp-input-bar">
            <button
              className={`cp-mic-btn ${recording ? "cp-mic-btn--recording" : ""}`}
              onClick={recording ? stopRecording : startRecording}
            >
             {recording ? "◾️" : (<img src="/mic.png" alt="Recording" style={{ width: "20px", height: "20px" }}/>)}
            </button>
            <div className="cp-input-container">
              <input
                className="cp-input"
                value={input}
                onChange={e => {
                  setIsVoiceMode(false); 
                  setInput(e.target.value);
                }}
                onKeyDown={e => e.key === "Enter" && triggerSendMessage(false)}
                placeholder={recording ? "Listening..." : `Ask ${ASSISTANT_NAME} anything...`}
              />
            </div>
            <button
              className="cp-send-btn"
              onClick={() => triggerSendMessage(false)}
              disabled={!input.trim() || loading}
            >
              Send →
            </button>
          </div>
        </main>

        {/* EVALUATION MATRIX PANEL */}
        <aside className="cp-eval-panel glass-panel">
          <h3 className="cp-eval-title">Evaluation</h3>

          {!scores ? (
            <div className="cp-eval-empty">
              <p>Send a message to see live scores here</p>
            </div>
          ) : (
            <>
              <div className="cp-total-ring">
                <span className="cp-total-num">{scores.total}</span>
                <span className="cp-total-den">/100</span>
              </div>
              <p className="cp-overall-label">Overall Score</p>

              {["accuracy", "clarity", "completeness", "relevance"].map(metric => (
                <div key={metric} className="cp-metric-row">
                  <div className="cp-metric-top">
                    <span className="cp-metric-label">
                      {metric.charAt(0).toUpperCase() + metric.slice(1)}
                    </span>
                    <span className="cp-metric-val">{scores[metric]}</span>
                  </div>
                  <div className="cp-bar-bg">
                    <div className="cp-bar-fill" style={{ width: `${scores[metric]}%` }} />
                  </div>
                </div>
              ))}

              <button className="cp-view-analytics" onClick={() => navigate("/analytics")}>
                View Full Analytics →
              </button>
            </>
          )}
        </aside>
      </div>

      {confirmDeleteId && (
        <div className="cp-modal-overlay" onClick={() => setConfirmDeleteId(null)}>
          <div className="cp-modal" onClick={e => e.stopPropagation()}>
            <p className="cp-modal-text">Delete this chat? This can't be undone.</p>
            <div className="cp-modal-actions">
              <button className="cp-modal-btn" onClick={() => setConfirmDeleteId(null)}>Cancel</button>
              <button className="cp-modal-btn cp-modal-btn--danger" onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}