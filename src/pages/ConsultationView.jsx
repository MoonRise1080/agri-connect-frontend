import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ReactMarkdown from "react-markdown";
import {
  ArrowLeft,
  Leaf,
  Send,
  ImagePlus,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Bot,
  User,
  Calendar,
  Tag,
  Sprout,
} from "lucide-react";

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const issueBadgeColor = {
  "pest infestation": "bg-purple-100 text-purple-700",
  disease: "bg-red-100 text-red-700",
  "nutrient deficiency": "bg-yellow-100 text-yellow-700",
  "water issues": "bg-blue-100 text-blue-700",
  "weather damage": "bg-orange-100 text-orange-700",
  "growth abnormalities": "bg-teal-100 text-teal-700",
  other: "bg-gray-100 text-gray-600",
};
const getBadge = (type = "") =>
  issueBadgeColor[type.toLowerCase()] ?? issueBadgeColor["other"];

// ── Chat bubble ──────────────────────────────────────────────────────────────
function ChatBubble({ message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      <div
        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
                       ${isUser ? "bg-green-600" : "bg-gray-800"}`}
      >
        {isUser ? (
          <User size={15} className="text-white" />
        ) : (
          <Bot size={15} className="text-white" />
        )}
      </div>

      <div
        className={`flex flex-col gap-2 max-w-[80%] ${isUser ? "items-end" : "items-start"}`}
      >
        {/* Image attached to this message */}
        {message.image_urls?.length > 0 && (
          <a
            href={message.image_urls[0].url}
            target="_blank"
            rel="noreferrer"
            className="block w-48 rounded-xl overflow-hidden border border-gray-200
                        hover:opacity-90 transition-opacity"
          >
            <img
              src={message.image_urls[0].url}
              alt="Attached"
              className="w-full h-auto object-cover"
            />
          </a>
        )}

        {/* Text bubble */}
        {message.text && (
          <div
            className={`px-4 py-3 rounded-2xl text-sm leading-relaxed
                 ${
                   isUser
                     ? "bg-green-600 text-white rounded-tr-sm"
                     : "bg-white border border-gray-100 text-gray-800 shadow-sm rounded-tl-sm"
                 }`}
          >
            {isUser ? (
              <span className="whitespace-pre-wrap">{message.text}</span>
            ) : (
              <ReactMarkdown
                components={{
                  p: ({ node, ...props }) => (
                    <p className="mb-2 last:mb-0" {...props} />
                  ),
                  strong: ({ node, ...props }) => (
                    <strong className="font-semibold" {...props} />
                  ),
                  ol: ({ node, ...props }) => (
                    <ol
                      className="list-decimal list-inside space-y-1 my-2"
                      {...props}
                    />
                  ),
                  ul: ({ node, ...props }) => (
                    <ul
                      className="list-disc list-inside space-y-1 my-2"
                      {...props}
                    />
                  ),
                  li: ({ node, ...props }) => (
                    <li className="leading-relaxed" {...props} />
                  ),
                  h1: ({ node, ...props }) => (
                    <h1 className="font-bold text-base mb-1" {...props} />
                  ),
                  h2: ({ node, ...props }) => (
                    <h2 className="font-semibold text-sm mb-1" {...props} />
                  ),
                  h3: ({ node, ...props }) => (
                    <h3 className="font-semibold text-sm mb-1" {...props} />
                  ),
                }}
              >
                {message.text}
              </ReactMarkdown>
            )}
          </div>
        )}

        {message.timestamp && (
          <span className="text-xs text-gray-400">
            {new Date(message.timestamp).toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        )}
      </div>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────
export default function ConsultationView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const BASE_URL = import.meta.env.VITE_BASE_API;
  const token = localStorage.getItem("token");

  const [consultation, setConsultation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [message, setMessage] = useState("");
  const [chatImage, setChatImage] = useState(null); // single { file, preview }
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState(null);

  const bottomRef = useRef(null);

  useEffect(() => {
    fetchConsultation();
  }, [id]);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [consultation?.conversation_history]);

  const fetchConsultation = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axios.get(`${BASE_URL}/api/consultations/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setConsultation(res.data);
    } catch (err) {
      setError(
        err.response?.status === 404
          ? "Consultation not found."
          : "Failed to load consultation.",
      );
    } finally {
      setLoading(false);
    }
  };

  const setChatImageFile = (file) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return alert("Image must be under 10MB.");
    if (chatImage) URL.revokeObjectURL(chatImage.preview);
    setChatImage({ file, preview: URL.createObjectURL(file) });
  };

  const removeChatImage = () => {
    if (chatImage) URL.revokeObjectURL(chatImage.preview);
    setChatImage(null);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!message.trim() && !chatImage) return;
    setSending(true);
    setChatError(null);

    try {
      const payload = new FormData();
      payload.append("message", message.trim() || "Please analyze this image.");
      if (chatImage) payload.append("image", chatImage.file); // single image field

      const res = await axios.post(
        `${BASE_URL}/api/consultations/${id}/chat`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } },
      );

      // Optimistically update conversation
      const userMsg = {
        role: "user",
        text: message.trim() || "Please analyze this image.",
        image_urls: res.data.new_image_url
          ? [{ url: res.data.new_image_url, mime_type: chatImage?.file.type }]
          : [],
        timestamp: new Date().toISOString(),
      };
      const aiMsg = {
        role: "model",
        text: res.data.ai_response,
        timestamp: res.data.timestamp,
      };

      setConsultation((prev) => ({
        ...prev,
        conversation_history: [
          ...(prev.conversation_history ?? []),
          userMsg,
          aiMsg,
        ],
      }));

      setMessage("");
      if (chatImage) URL.revokeObjectURL(chatImage.preview);
      setChatImage(null);
    } catch (err) {
      setChatError(
        err.response?.data?.message ?? "Failed to send. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  const handleMarkCompleted = async () => {
    try {
      await axios.put(
        `${BASE_URL}/api/consultations/${id}`,
        { status: "completed" },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );
      setConsultation((prev) => ({ ...prev, status: "completed" }));
    } catch {
      alert("Failed to update status.");
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this consultation? This cannot be undone."))
      return;
    try {
      await axios.delete(`${BASE_URL}/api/consultations/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      navigate("/ai-consultation");
    } catch {
      alert("Failed to delete.");
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  if (loading)
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-gray-400">
          <Loader2 size={28} className="animate-spin mr-3" /> Loading
          consultation...
        </div>
        <Footer />
      </div>
    );

  if (error || !consultation)
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <AlertCircle size={40} className="mx-auto mb-3 text-red-400" />
            <p className="text-gray-600">{error}</p>
            <button
              onClick={() => navigate("/ai-consultation")}
              className="mt-4 text-green-700 text-sm underline"
            >
              Back to consultations
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );

  const history = consultation.conversation_history ?? [];
  const isCompleted = consultation.status === "completed";

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-6 flex flex-col gap-6">
        {/* Back + info card */}
        <div>
          <button
            onClick={() => navigate("/ai-consultation")}
            className="inline-flex items-center gap-1.5 text-sm text-gray-500
                             hover:text-green-700 transition-colors mb-4"
          >
            <ArrowLeft size={15} /> Back to consultations
          </button>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div
              className="h-1"
              style={{ background: "linear-gradient(90deg, #166534, #4ade80)" }}
            />
            <div className="p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <h1 className="text-xl font-bold text-gray-900 leading-snug">
                  {consultation.title || "Consultation"}
                </h1>
                <span
                  className={`flex-shrink-0 text-xs font-medium px-2.5 py-1 rounded-full
                                  ${isCompleted ? "bg-gray-100 text-gray-500" : "bg-green-50 text-green-700"}`}
                >
                  {isCompleted ? "Completed" : "Active"}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full
                                 text-xs font-medium bg-green-50 text-green-700"
                >
                  <Sprout size={11} /> {consultation.crop_type}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full
                                  text-xs font-medium ${getBadge(consultation.issue_type)}`}
                >
                  <Tag size={11} /> {consultation.issue_type}
                </span>
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full
                                 text-xs font-medium bg-gray-100 text-gray-500"
                >
                  <Calendar size={11} /> {formatDate(consultation.created_at)}
                </span>
              </div>

              <div className="bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-600 leading-relaxed">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
                  Problem Description
                </p>
                {consultation.problem_description}
              </div>

              {/* Initial image if any */}
              {consultation.image_urls?.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                    Uploaded Photo
                  </p>
                  <a
                    href={consultation.image_urls[0]}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block"
                  >
                    <img
                      src={consultation.image_urls[0]}
                      alt="Consultation photo"
                      className="h-32 w-auto rounded-xl border border-gray-200
                                    hover:opacity-90 transition-opacity object-cover"
                    />
                  </a>
                </div>
              )}

              <div className="flex gap-2 mt-5 pt-4 border-t border-gray-100">
                {!isCompleted && (
                  <button
                    onClick={handleMarkCompleted}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs
                                     font-medium text-green-700 border border-green-200
                                     hover:bg-green-50 transition-colors"
                  >
                    <CheckCircle2 size={13} /> Mark as Completed
                  </button>
                )}
                <button
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs
                                   font-medium text-red-600 border border-red-100
                                   hover:bg-red-50 transition-colors ml-auto"
                >
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Conversation thread */}
        <div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Conversation
          </h2>
          <div
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5
                          flex flex-col gap-5"
          >
            {history.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">
                No messages yet.
              </p>
            ) : (
              history.map((msg, i) => <ChatBubble key={i} message={msg} />)
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Reply box */}
        {isCompleted ? (
          <div className="bg-gray-100 rounded-2xl px-5 py-4 text-center text-sm text-gray-500">
            This consultation is completed. Start a new one for further
            questions.
          </div>
        ) : (
          <form
            onSubmit={handleSend}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
          >
            <div className="p-4">
              {chatError && (
                <div
                  className="flex items-center gap-2 text-red-600 text-xs mb-3
                                bg-red-50 border border-red-100 rounded-lg px-3 py-2"
                >
                  <AlertCircle size={13} /> {chatError}
                </div>
              )}

              {/* Single image preview */}
              {chatImage && (
                <div className="relative inline-block mb-3">
                  <img
                    src={chatImage.preview}
                    alt="Preview"
                    className="h-20 w-auto rounded-lg border border-gray-200 object-cover"
                  />
                  <button
                    type="button"
                    onClick={removeChatImage}
                    className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5
                                     hover:bg-black/80 transition-colors"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              )}

              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend(e);
                  }
                }}
                placeholder="Ask a follow-up question... (Enter to send)"
                rows={3}
                className="w-full text-sm text-gray-800 placeholder-gray-400
                           resize-none focus:outline-none leading-relaxed"
              />
            </div>

            <div
              className="flex items-center justify-between px-4 py-3
                            border-t border-gray-100 bg-gray-50"
            >
              {!chatImage ? (
                <label
                  className="inline-flex items-center gap-1.5 text-xs font-medium
                                  text-gray-500 hover:text-green-700 cursor-pointer transition-colors"
                >
                  <ImagePlus size={15} /> Attach photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setChatImageFile(e.target.files[0])}
                  />
                </label>
              ) : (
                <span className="text-xs text-green-600 font-medium">
                  1 photo attached
                </span>
              )}

              <button
                type="submit"
                disabled={sending || (!message.trim() && !chatImage)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl
                                 text-sm font-semibold text-white transition-all
                                 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: "linear-gradient(135deg, #166534, #15803d)",
                }}
              >
                {sending ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Sending...
                  </>
                ) : (
                  <>
                    <Send size={14} /> Send
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}
