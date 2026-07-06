import { useState, useEffect, useCallback } from "react";
import AuroraBackground from "../components/AuroraBackground";
import Sidebar from "../components/Sidebar";
import ChatPanel from "../components/ChatPanel";
import DebugDrawer from "../components/DebugDrawer";
import { useAuth } from "../context/AuthContext";
import { workspaces as wsApi, documents as docApi, chat as chatApi } from "../lib/api";

export default function Dashboard() {
  const { logout } = useAuth();
  const [workspaceList, setWorkspaceList] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [messages, setMessages] = useState([]);
  const [toolCalls, setToolCalls] = useState([]);
  const [lastRetrieval, setLastRetrieval] = useState([]);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [sending, setSending] = useState(false);
  const [lastLatencyMs, setLastLatencyMs] = useState(null);
  const [lastHit, setLastHit] = useState(null);
  const [lastTokens, setLastTokens] = useState(null);
  const [error, setError] = useState("");

  const loadWorkspaces = useCallback(async () => {
    const res = await wsApi.list();
    setWorkspaceList(res.data);
    if (!activeWorkspace && res.data.length > 0) setActiveWorkspace(res.data[0]);
  }, [activeWorkspace]);

  useEffect(() => {
    loadWorkspaces();
  }, []);

  const loadWorkspaceData = useCallback(async (ws) => {
    if (!ws) return;
    const [docsRes, msgsRes, toolsRes] = await Promise.all([
      docApi.list(ws.id),
      chatApi.history(ws.id),
      chatApi.toolCalls(ws.id),
    ]);
    setDocuments(docsRes.data);
    setMessages(
      msgsRes.data.map((m) => ({ role: m.role, content: m.content, citations: m.citations }))
    );
    setToolCalls(toolsRes.data);
    setLastRetrieval([]);
  }, []);

  useEffect(() => {
    loadWorkspaceData(activeWorkspace);
  }, [activeWorkspace, loadWorkspaceData]);

  async function handleCreateWorkspace(name) {
    const res = await wsApi.create(name);
    setWorkspaceList((prev) => [...prev, res.data]);
    setActiveWorkspace(res.data);
  }

  async function handleUpload(file) {
    setUploadStatus("uploading");
    try {
      await docApi.upload(activeWorkspace.id, file);
      const res = await docApi.list(activeWorkspace.id);
      setDocuments(res.data);
      setUploadStatus("done");
      setTimeout(() => setUploadStatus(null), 1800);
    } catch (e) {
      setUploadStatus(null);
      setError(e?.response?.data?.detail || "Upload failed");
    }
  }

  async function handleSend(text) {
    setSending(true);
    setError("");
   
    setMessages((prev) => [...prev, { role: "user", content: text, citations: [] }]);
    try {
      const res = await chatApi.send(activeWorkspace.id, text);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.data.answer, citations: res.data.citations },
      ]);
      setLastRetrieval(res.data.debug_retrieval);
      setLastLatencyMs(res.data.latency_ms);
      setLastHit(res.data.debug_retrieval.length > 0);
       setLastTokens(res.data.total_tokens);
      if (res.data.tool_calls?.length) {
        setToolCalls((prev) => [...res.data.tool_calls, ...prev]);
      }
    } catch (e) {
      setError(e?.response?.data?.detail || "The assistant is temporarily unavailable.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex h-screen">
      <AuroraBackground />
      <Sidebar
        workspaceList={workspaceList}
        activeWorkspace={activeWorkspace}
        onSelectWorkspace={setActiveWorkspace}
        onCreateWorkspace={handleCreateWorkspace}
        documents={documents}
        onUpload={handleUpload}
        uploadStatus={uploadStatus}
        onLogout={logout}
      />
      <ChatPanel
        workspace={activeWorkspace}
        messages={messages}
        onSend={handleSend}
        sending={sending}
        error={error}
      />      
      <DebugDrawer lastRetrieval={lastRetrieval} toolCalls={toolCalls} lastLatencyMs={lastLatencyMs} lastHit={lastHit} lastTokens={lastTokens} />
    </div>
  );
}
