import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, ScanLine, AlertCircle } from "lucide-react";

function CitationChip({ citation }) {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] text-mono bg-action/10 text-action border border-action/25 rounded-md px-1.5 py-0.5 mr-1.5 mt-1.5">
      {citation.document}#{citation.chunk_index}
    </span>
  );
}

function Message({ msg }) {
  const isUser = msg.role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? "bg-signal/15 border border-signal/25 text-ink"
            : "glass text-ink"
        }`}
      >
        <p className="whitespace-pre-wrap">{msg.content}</p>
        {msg.citations && msg.citations.length > 0 && (
          <div className="flex flex-wrap mt-1">
            {msg.citations.map((c, i) => (
              <CitationChip key={i} citation={c} />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function ChatPanel({ workspace, messages, onSend, sending, error }) {
  const [input, setInput] = useState("");
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  function submit(e) {
    e.preventDefault();
    if (!input.trim() || sending) return;
    onSend(input.trim());
    setInput("");
  }

  if (!workspace) {
    return (
      <div className="flex-1 flex items-center justify-center text-mute text-sm">
        Select or create a workspace to start.
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-screen py-4 pr-4">
      <div className="glass-raised rounded-2xl flex-1 flex flex-col overflow-hidden relative">
        {/* signature element: a retrieval "scan" sweep across the header while the vector search + model run */}
        <div className="relative border-b border-white/8 px-5 py-3.5 flex items-center justify-between overflow-hidden">
          <div>
            <p className="text-display text-sm font-semibold">{workspace.name}</p>
            <p className="text-mono text-[11px] text-mute">workspace_id · {workspace.id.slice(0, 8)}</p>
          </div>
          {sending && (
            <div className="flex items-center gap-1.5 text-signal text-[11px] text-mono">
              <ScanLine size={13} className="animate-pulse" />
              retrieving &amp; reasoning…
            </div>
          )}
          {sending && (
            <div className="absolute bottom-0 left-0 w-1/3 h-[1.5px] bg-signal/80 animate-scan" />
          )}
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {messages.length === 0 && (
            <div className="text-mute text-sm text-center mt-16">
              Ask something grounded in this workspace's documents.
            </div>
          )}
          {messages.map((m, i) => (
            <Message key={i} msg={m} />
          ))}
          {error && (
            <div className="flex items-center gap-2 text-danger text-xs px-1">
              <AlertCircle size={13} /> {error}
            </div>
          )}
        </div>

        <form onSubmit={submit} className="border-t border-white/8 p-3 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask this workspace's documents…"
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-signal/50 focus:ring-1 focus:ring-signal/30 transition"
          />
          <button
            type="submit"
            disabled={sending}
            className="bg-signal/90 hover:bg-signal text-void rounded-xl px-4 flex items-center justify-center transition disabled:opacity-50"
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
