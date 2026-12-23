import { useState, useRef, useEffect } from "react";
import { useApp } from "../context/AppContext";
import client from "../api";
import { MessageCircle, X, Send, Loader2, Sparkles } from "lucide-react";

const SUGGESTIONS = [
  "Where do I report littering?",
  "How do I sort my waste into bins?",
  "What happens after I file a report?",
];

export default function ChatBubble() {
  const { city } = useApp();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hi! I can help you find the right page, or answer questions about waste segregation and local pollution facts. What do you need?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [configured, setConfigured] = useState(true);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  const send = async (text) => {
    const userMsg = { role: "user", content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    try {
      const history = messages
        .filter((m) => !m.isIntro)
        .map((m) => ({ role: m.role, content: m.content }));
      const res = await client.post("/api/assistant/chat", {
        message: text,
        history,
        city: city || null,
      }).then((r) => r.data);
      setConfigured(res.configured !== false);
      setMessages([...newMessages, { role: "assistant", content: res.reply }]);
    } catch {
      setMessages([...newMessages, { role: "assistant", content: "Something went wrong reaching the assistant. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    send(input.trim());
  };

  return (
    <>
      {/* Floating toggle button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-[1500] bg-amber hover:bg-amber-dark text-ink rounded-full p-4 shadow-xl transition"
        title="Ask CleanBharat"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>

      {open && (
        <div className="fixed bottom-24 right-5 z-[1500] w-[90vw] max-w-sm h-[65vh] max-h-[520px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-ink text-white px-4 py-3 flex items-center gap-2">
            <Sparkles size={16} className="text-amber" />
            <div>
              <p className="font-display font-bold text-lg leading-tight">Ask CleanBharat</p>
              <p className="text-xs text-white/60 leading-tight">Navigation help & waste facts</p>
            </div>
          </div>

          {!configured && (
            <div className="bg-amber/10 text-amber-dark text-xs px-3 py-2 border-b border-amber/20">
              Running in basic mode — full AI answers need an API key set on the backend.
            </div>
          )}

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                    m.role === "user" ? "bg-ink text-white rounded-br-sm" : "bg-gray-100 text-ink-text rounded-bl-sm"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 rounded-xl rounded-bl-sm px-3 py-2">
                  <Loader2 size={14} className="animate-spin text-gray-400" />
                </div>
              </div>
            )}
          </div>

          {/* Suggestions (only before first real exchange) */}
          {messages.length === 1 && (
            <div className="px-3 pb-2 flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="text-xs bg-gray-50 hover:bg-amber/10 border border-gray-200 rounded-full px-2.5 py-1 text-gray-600"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form onSubmit={handleSubmit} className="border-t border-gray-100 p-2.5 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="flex-1 text-sm px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-amber"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="bg-amber disabled:bg-gray-200 disabled:text-gray-400 text-ink rounded-lg px-3 hover:bg-amber-dark transition"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
