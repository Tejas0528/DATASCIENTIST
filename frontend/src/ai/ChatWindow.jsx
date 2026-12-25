import React, { useEffect, useRef, useState } from "react";
import { Bot, Send, Trash2, User } from "lucide-react";
import { aiService } from "../services/aiService";
import { extractErrorMessage } from "../services/api";
import Button from "../components/common/Button";
import ErrorMessage from "../components/common/ErrorMessage";
import { SafeLottie } from "../components/common/Loader";

const STARTER_QUESTIONS = [
  "What is my total revenue?",
  "Which product has the highest sales?",
  "What is my best-performing category?",
  "What are the important business trends?",
  "Predict next month's revenue.",
  "Summarize my business performance.",
];

export default function ChatWindow({ dataset }) {
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!dataset?.id) return;
    let active = true;
    setLoadingHistory(true);
    setError("");
    aiService
      .getChatHistory(dataset.id)
      .then((res) => {
        if (active) setMessages(Array.isArray(res) ? res : res?.messages || []);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, "Failed to load chat history."));
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [dataset?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const submitQuestion = async (textToAsk) => {
    const q = (textToAsk ?? question).trim();
    if (!q || !dataset?.id || sending) return;
    setQuestion("");
    setError("");
    setMessages((prev) => [...prev, { role: "user", content: q }]);
    setSending(true);
    try {
      const res = await aiService.askChatbot(dataset.id, q);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.answer || "Analysis complete.",
          mode: res.mode,
          suggested_followups: res.suggested_followups || [],
        },
      ]);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to answer question right now."));
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    if (!dataset?.id) return;
    setError("");
    try {
      await aiService.clearChatHistory(dataset.id);
      setMessages([]);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to clear chat history."));
    }
  };

  return (
    <div className="glass-card flex h-[calc(100vh-210px)] min-h-[540px] flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl gradient-primary text-white">
            <Bot size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              LiveBoard AI Assistant
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Grounded in <span className="font-semibold">{dataset?.name}</span>
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <Button size="sm" variant="ghost" icon={Trash2} onClick={handleClear}>
            Clear Chat
          </Button>
        )}
      </div>

      {/* Messages Area */}
      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {loadingHistory ? (
          <div className="flex h-full items-center justify-center">
            <SafeLottie name="chatbot" className="h-20 w-20" />
          </div>
        ) : messages.length === 0 ? (
          <div className="mx-auto flex max-w-xl flex-col items-center py-8 text-center">
            <SafeLottie name="chatbot" className="h-24 w-24" />
            <h4 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
              Ask anything about your business data
            </h4>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Every answer runs live analytical functions on your active dataset before explaining
              results.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => submitQuestion(q)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-600"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={idx}
                className={`flex items-start gap-3 ${isUser ? "justify-end" : "justify-start"}`}
              >
                {!isUser && (
                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                    <Bot size={16} />
                  </div>
                )}

                <div className={`max-w-[82%] space-y-2 ${isUser ? "items-end" : ""}`}>
                  <div
                    className={`whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-6 ${
                      isUser
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100"
                    }`}
                  >
                    {msg.content}
                  </div>

                  {!isUser &&
                    Array.isArray(msg.suggested_followups) &&
                    msg.suggested_followups.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {msg.suggested_followups.map((f, fIdx) => (
                          <button
                            key={fIdx}
                            type="button"
                            onClick={() => submitQuestion(f)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    )}
                </div>

                {isUser && (
                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                    <User size={16} />
                  </div>
                )}
              </div>
            );
          })
        )}

        {sending && (
          <div className="flex items-center gap-3">
            <SafeLottie name="ai-thinking" className="h-10 w-10" />
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Running analytics and preparing response...
            </span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="px-5 pb-2">
          <ErrorMessage message={error} />
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion();
        }}
        className="flex items-center gap-2 border-t border-slate-200/80 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-900/80"
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask a question about revenue, products, trends, or forecasts..."
          aria-label="Ask AI Assistant"
          className="input flex-1"
        />
        <Button type="submit" loading={sending} icon={Send} disabled={!question.trim()}>
          Send
        </Button>
      </form>
    </div>
  );
}
