import React, { useEffect, useState } from "react";
import api from "../services/api";
import { Sparkles, MessageSquare, Send, Calendar, RefreshCw, FileText, Bot } from "lucide-react";

interface AiReport {
  id: string;
  type: string;
  content: string;
  createdAt: string;
}

const AiReports: React.FC = () => {
  const [reports, setReports] = useState<AiReport[]>([]);
  const [currentBrief, setCurrentBrief] = useState<string>("");
  const [loadingBrief, setLoadingBrief] = useState(false);
  const [activeReportId, setActiveReportId] = useState<string | null>(null);

  // Chat interface state
  const [chatMessages, setChatMessages] = useState<Array<{ sender: "user" | "ai"; text: string }>>([
    { sender: "ai", text: "Hello! I am Operations AI. Ask me anything about SwiftServe operations, invoices, SLA compliance, or inventory forecasts!" },
  ]);
  const [userInput, setUserInput] = useState("");
  const [loadingChat, setLoadingChat] = useState(false);

  const fetchReports = async () => {
    try {
      const res = await api.get("/ai/reports");
      setReports(res.data);
      if (res.data.length > 0 && !currentBrief) {
        setCurrentBrief(res.data[0].content);
        setActiveReportId(res.data[0].id);
      }
    } catch (err) {
      console.error("Error fetching AI reports:", err);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleGenerateBrief = async () => {
    try {
      setLoadingBrief(true);
      const res = await api.post("/ai/morning-brief");
      setCurrentBrief(res.data.content);
      setActiveReportId(res.data.id);
      fetchReports();
    } catch (err) {
      console.error("Error generating morning brief:", err);
    } finally {
      setLoadingBrief(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || loadingChat) return;

    const userMessage = userInput.trim();
    setChatMessages((prev) => [...prev, { sender: "user", text: userMessage }]);
    setUserInput("");
    setLoadingChat(true);

    try {
      const res = await api.post("/ai/chat", { question: userMessage });
      setChatMessages((prev) => [...prev, { sender: "ai", text: res.data.answer }]);
    } catch (err) {
      console.error("Error asking operations AI:", err);
      setChatMessages((prev) => [
        ...prev,
        { sender: "ai", text: "Apologies, I encountered an issue accessing the database. Please try again." },
      ]);
    } finally {
      setLoadingChat(false);
    }
  };

  // Inline basic markdown rendering for simplicity and clean layout
  const renderMarkdown = (text: string) => {
    if (!text) return null;
    return text.split("\n").map((line, idx) => {
      if (line.startsWith("### ")) {
        return (
          <h3 key={idx} className="text-sm font-extrabold text-foreground uppercase tracking-wider mt-6 mb-2 border-b border-border pb-1">
            {line.replace("### ", "")}
          </h3>
        );
      }
      if (line.startsWith("- ")) {
        // Parse bold elements in bullet points
        const content = line.replace("- ", "");
        return (
          <li key={idx} className="text-xs leading-relaxed text-foreground list-disc ml-4 my-1.5">
            {parseBold(content)}
          </li>
        );
      }
      return <p key={idx} className="text-xs leading-relaxed text-muted-foreground my-2">{parseBold(line)}</p>;
    });
  };

  const parseBold = (content: string) => {
    const parts = content.split("**");
    return parts.map((part, index) => (index % 2 === 1 ? <strong key={index} className="font-extrabold text-foreground">{part}</strong> : part));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-130px)]">
      {/* Morning Brief Section */}
      <div className="lg:col-span-2 bg-card border border-border rounded-2xl flex flex-col overflow-hidden h-full shadow-sm">
        <div className="p-4 border-b border-border flex items-center justify-between bg-secondary/20">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <h2 className="font-extrabold text-md">AI Morning Briefing</h2>
          </div>
          <button
            onClick={handleGenerateBrief}
            disabled={loadingBrief}
            className="flex items-center gap-1.5 bg-primary hover:bg-primary/95 disabled:opacity-50 text-primary-foreground text-xs font-bold py-1.5 px-3 rounded-lg shadow transition-all"
          >
            {loadingBrief ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>Generate Today's Brief</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loadingBrief ? (
            <div className="h-full flex items-center justify-center">
              <div className="flex flex-col items-center gap-4 text-center">
                <RefreshCw className="w-8 h-8 text-primary animate-spin" />
                <div>
                  <p className="text-sm font-semibold">Analyzing Operational Intelligence...</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Querying tickets, SLAs, and inventory logs</p>
                </div>
              </div>
            </div>
          ) : currentBrief ? (
            <div className="prose dark:prose-invert max-w-none">
              {renderMarkdown(currentBrief)}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-center text-sm text-muted-foreground">
              No morning brief generated yet. Click "Generate Today's Brief" above.
            </div>
          )}
        </div>
      </div>

      {/* Right Column: AI Chat Panel & History */}
      <div className="flex flex-col gap-6 h-full">
        {/* Chat assistant Panel */}
        <div className="flex-1 bg-card border border-border rounded-2xl flex flex-col overflow-hidden h-1/2 shadow-sm">
          <div className="p-4 border-b border-border flex items-center gap-2 bg-secondary/20">
            <Bot className="w-5 h-5 text-primary" />
            <h2 className="font-extrabold text-md">Ask Operations AI</h2>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed ${
                    msg.sender === "user"
                      ? "bg-primary text-primary-foreground rounded-tr-none shadow"
                      : "bg-secondary text-foreground rounded-tl-none border border-border"
                  }`}
                >
                  {msg.sender === "ai" ? renderMarkdown(msg.text) : msg.text}
                </div>
              </div>
            ))}
            {loadingChat && (
              <div className="flex justify-start">
                <div className="bg-secondary text-muted-foreground rounded-2xl rounded-tl-none border border-border p-3 text-xs flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Operations AI is compiling response...</span>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSendMessage} className="p-3 border-t border-border flex gap-2">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder="e.g. Predict inventory shortages..."
              className="flex-1 bg-secondary/50 border border-border rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <button
              type="submit"
              disabled={loadingChat || !userInput.trim()}
              className="bg-primary text-primary-foreground hover:bg-primary/95 disabled:opacity-50 p-2 rounded-xl transition-all shadow"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* History Panel */}
        <div className="h-1/2 bg-card border border-border rounded-2xl flex flex-col overflow-hidden shadow-sm">
          <div className="p-4 border-b border-border bg-secondary/20 flex items-center gap-2">
            <FileText className="w-4 h-4 text-muted-foreground" />
            <h2 className="font-extrabold text-sm">Briefings Archive</h2>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {reports.length === 0 ? (
              <div className="text-center text-xs text-muted-foreground py-10">No archive briefings found.</div>
            ) : (
              reports.map((report) => (
                <button
                  key={report.id}
                  onClick={() => {
                    setCurrentBrief(report.content);
                    setActiveReportId(report.id);
                  }}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
                    activeReportId === report.id
                      ? "bg-primary/10 border-primary text-primary"
                      : "bg-secondary/40 border-border text-foreground hover:bg-secondary"
                  }`}
                >
                  <Calendar className="w-4 h-4 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">Morning briefing report</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {new Date(report.createdAt).toLocaleString()}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AiReports;
