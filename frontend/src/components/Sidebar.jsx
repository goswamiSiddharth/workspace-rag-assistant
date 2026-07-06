import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, FileText, Layers, LogOut, UploadCloud, CheckCircle2 } from "lucide-react";

export default function Sidebar({
  workspaceList,
  activeWorkspace,
  onSelectWorkspace,
  onCreateWorkspace,
  documents,
  onUpload,
  uploadStatus,
  onLogout,
}) {
  const [newName, setNewName] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const fileInput = useRef(null);

  function submitCreate(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateWorkspace(newName.trim());
    setNewName("");
    setShowCreate(false);
  }

  return (
    <div className="w-72 flex flex-col gap-4 p-4 h-screen">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Layers size={16} className="text-signal" />
          <span className="text-display text-sm font-semibold tracking-wide">WORKSPACES</span>
        </div>
        <button onClick={() => setShowCreate((s) => !s)} className="text-mute hover:text-signal transition">
          <Plus size={16} />
        </button>
      </div>

      <AnimatePresence>
        {showCreate && (
          <motion.form
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            onSubmit={submitCreate}
            className="overflow-hidden"
          >
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Client A"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none focus:border-signal/50"
            />
          </motion.form>
        )}
      </AnimatePresence>

      <div className="glass rounded-xl p-1.5 flex flex-col gap-1 max-h-52 overflow-y-auto">
        {workspaceList.length === 0 && (
          <p className="text-mute text-xs px-2.5 py-3">No workspaces yet — create one above.</p>
        )}
        {workspaceList.map((ws) => (
          <button
            key={ws.id}
            onClick={() => onSelectWorkspace(ws)}
            className={`text-left px-3 py-2 rounded-lg text-sm transition flex items-center justify-between ${
              activeWorkspace?.id === ws.id
                ? "bg-signal/10 text-signal border border-signal/30"
                : "hover:bg-white/5 text-mute border border-transparent"
            }`}
          >
            <span className="truncate">{ws.name}</span>
            {activeWorkspace?.id === ws.id && (
              <span className="w-1.5 h-1.5 rounded-full bg-signal animate-pulse-ring" />
            )}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 px-1 mt-2">
        <FileText size={14} className="text-action" />
        <span className="text-display text-xs font-semibold tracking-wide text-mute">
          DOCUMENTS {activeWorkspace ? `· ${activeWorkspace.name}` : ""}
        </span>
      </div>

      <div className="glass rounded-xl p-2 flex-1 overflow-y-auto flex flex-col gap-1.5">
        {!activeWorkspace && <p className="text-mute text-xs px-2 py-3">Select a workspace first.</p>}
        {activeWorkspace &&
          documents.map((doc) => (
            <div
              key={doc.id}
              className="px-2.5 py-2 rounded-lg bg-white/[0.03] border border-white/5 flex items-center gap-2"
            >
              <FileText size={13} className="text-mute shrink-0" />
              <div className="min-w-0">
                <p className="text-xs truncate">{doc.filename}</p>
                <p className="text-[10px] text-mono text-mute">{doc.num_chunks} chunks</p>
              </div>
            </div>
          ))}
        {activeWorkspace && documents.length === 0 && (
          <p className="text-mute text-xs px-2 py-3">No documents ingested yet.</p>
        )}
      </div>

      {activeWorkspace && (
        <label className="glass rounded-xl px-3 py-2.5 flex items-center gap-2 text-xs cursor-pointer hover:border-signal/30 border border-transparent transition">
          {uploadStatus === "uploading" ? (
            <>
              <UploadCloud size={14} className="text-signal animate-pulse" />
              <span className="text-mute">Ingesting…</span>
            </>
          ) : uploadStatus === "done" ? (
            <>
              <CheckCircle2 size={14} className="text-signal" />
              <span className="text-mute">Ingested</span>
            </>
          ) : (
            <>
              <UploadCloud size={14} className="text-mute" />
              <span className="text-mute">Upload .pdf / .docx / .txt / .md</span>
            </>
          )}
          <input
            ref={fileInput}
            type="file"
            accept=".pdf,.docx,.txt,.md"
            className="hidden"
            onChange={(e) => e.target.files[0] && onUpload(e.target.files[0])}
          />
        </label>
      )}

      <button
        onClick={onLogout}
        className="flex items-center gap-2 text-mute hover:text-danger text-xs px-1 py-1 transition"
      >
        <LogOut size={13} /> Sign out
      </button>
    </div>
  );
}
