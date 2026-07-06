import { motion } from "framer-motion";
import { Radar, Wrench, CheckCircle2, XCircle } from "lucide-react";

function SimilarityBar({ value }) {
  return (
    <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden mt-1">
      <div
        className="h-full bg-signal/70 rounded-full"
        style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }}
      />
    </div>
  );
}

export default function DebugDrawer({ lastRetrieval, toolCalls, lastLatencyMs, lastHit, lastTokens }) {
  return (
    <div className="w-80 flex flex-col gap-4 py-4 pr-4 h-screen overflow-hidden">
      <div className="glass-raised rounded-2xl p-4 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Radar size={14} className="text-signal" />
            <span className="text-display text-xs font-semibold tracking-wide">RETRIEVAL TRACE</span>
          </div>
          {lastLatencyMs != null && (
          <span className="text-mono text-[10px] text-mute text-right">
            {lastLatencyMs}ms · {lastHit ? "hit" : "miss"}{lastTokens ? ` · ${lastTokens}tok` : ""}
          </span>
          )}
        </div>
        <div className="space-y-2.5">
          {lastRetrieval?.map((c, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white/[0.03] border border-white/5 rounded-lg p-2.5"
            >
              <div className="flex justify-between items-baseline">
                <span className="text-mono text-[11px] text-action">{c.document}#{c.chunk_index}</span>
                <span className="text-mono text-[10px] text-mute">{c.similarity.toFixed(3)}</span>
              </div>
              <SimilarityBar value={c.similarity} />
              <p className="text-[11px] text-mute mt-1.5 line-clamp-2">{c.preview}</p>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="glass-raised rounded-2xl p-4 flex-1 overflow-y-auto">
        <div className="flex items-center gap-2 mb-3">
          <Wrench size={14} className="text-action" />
          <span className="text-display text-xs font-semibold tracking-wide">TOOL CALL LOG</span>
        </div>
        {(!toolCalls || toolCalls.length === 0) && (
          <p className="text-mute text-xs">No tool calls yet.</p>
        )}
        <div className="space-y-2">
          {toolCalls?.map((t, i) => (
            <div key={i} className="bg-white/[0.03] border border-white/5 rounded-lg p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-mono text-[11px]">{t.tool_name}</span>
                {t.status === "success" ? (
                  <CheckCircle2 size={13} className="text-signal" />
                ) : (
                  <XCircle size={13} className="text-danger" />
                )}
              </div>
              <p className="text-[10px] text-mono text-mute mt-1 truncate">
                {JSON.stringify(t.arguments)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
