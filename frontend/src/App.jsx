import { useEffect, useRef, useState } from "react"
import ReactMarkdown from "react-markdown"
const API_BASE = import.meta.env.VITE_API_BASE

function App() {
  const fileInput = useRef(null)

  const [files, setFiles] = useState([])
  const [analyzing, setAnalyzing] = useState(false)
  const [analyzed, setAnalyzed] = useState(false)

  const [activeFeature, setActiveFeature] = useState("")
  const [question, setQuestion] = useState("")
  const [mode, setMode] = useState("material")
  const [chatAnswer, setChatAnswer] = useState("")
  const [chatMessages, setChatMessages] = useState([])
  const [chatError, setChatError] = useState("")
  const [asking, setAsking] = useState(false)

  const [quizTopic, setQuizTopic] = useState("");
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizMessage, setQuizMessage] = useState("");
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState({});

  const [videoTopic, setVideoTopic] = useState("Data reduction");
  const [videoJobId, setVideoJobId] = useState("");
  const [videoStatus, setVideoStatus] = useState(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState(""); 

  const handleFiles = (event) => {
    const selectedFiles = Array.from(event.target.files)

    if (selectedFiles.length > 0) {
      setFiles((previousFiles) => {
        const newFiles = selectedFiles.filter(
          (newFile) =>
            !previousFiles.some(
              (existingFile) =>
                existingFile.name === newFile.name &&
                existingFile.size === newFile.size
            )
        )

        return [...previousFiles, ...newFiles]
      })
    }

    event.target.value = ""
  }

  const removeFile = (indexToRemove) => {
    setFiles((previousFiles) =>
      previousFiles.filter((_, index) => index !== indexToRemove)
    )
  }

  const getFileType = (file) => {
    const extension = file.name.split(".").pop().toLowerCase()

    if (extension === "pdf") return "PDF"
    if (["jpg", "jpeg", "png"].includes(extension)) return "IMAGE"

    return "FILE"
  }

  
const analyzeFiles = async () => {
  if (files.length === 0) {
    alert("Please select a file first.")
    return
  }

  if (files.length > 1) {
    alert(
      "For now, please select one file. The current backend API accepts one file per upload, and we need to confirm how it handles multiple uploads."
    )
    return
  }

  setAnalyzing(true)

  try {
    const formData = new FormData()
    formData.append("file", files[0])

    const response = await fetch(
      `${API_BASE}/api/content/upload`,
      {
        method: "POST",
        body: formData,
      }
    )

    const result = await response.text()

    if (
      !response.ok ||
      result.startsWith("Upload failed") ||
      result.startsWith("Please select")
    ) {
      throw new Error(result || "File upload failed.")
    }

    setAnalyzed(true)
  } catch (error) {
    alert(
      `Upload failed: ${error.message}\n\nCheck that the backend is running and accessible.`
    )
 
  } finally {
    setAnalyzing(false)
  }
}

const askAI = async () => {
  const questionText = question.trim()
  if (!questionText) {
    setChatError("Please type a question.")
    return
  }

  if (mode === "material" && files.length === 0) {
    setChatError("Please upload your study material first, then ask a question in Study Material mode.")
    return
  }

  setAsking(true)
  setChatError("")
  setQuestion("")
  setChatMessages((previous) => [...previous, { role: "user", content: questionText }])

  try {
    const body = new URLSearchParams({ question: questionText, mode })
    const start = await fetch(`${API_BASE}/api/chat/ask/start`, {
      method: "POST",
      body,
    })

    if (!start.ok) throw new Error(`Request failed: ${start.status}`)
    const result = await start.json()
    const jobId = result.jobId
    if (!jobId) throw new Error("Backend did not return a job ID.")

    while (true) {
      await new Promise((resolve) => setTimeout(resolve, 4000))
      const response = await fetch(`${API_BASE}/api/chat/ask/status/${jobId}`)
      const data = await response.json()

      if (data.state === "DONE") {
        const answer = data.answer || "No answer received."
        setChatAnswer(answer)
        setChatMessages((previous) => [...previous, { role: "assistant", content: answer }])
        break
      }

      if (data.state === "FAILED" || data.state === "NOT_FOUND" || response.status === 404) {
        throw new Error(data.error || "Job not found. Please try again.")
      }

      if (!response.ok) throw new Error(`Status request failed: ${response.status}`)
    }
  } catch (error) {
    setChatError(error.message || "Unable to connect to Ask AI.")
  } finally {
    setAsking(false)
  }
}

  const generateQuiz = async (topic) => {
    const body = new URLSearchParams({ topic });

    const res = await fetch(`${API_BASE}/api/quiz/generate`, {
      method: "POST",
      body,
    });

    const text = (await res.text()).trim();

    if (!res.ok || !/^Q1\./.test(text)) {
      return { message: text || "Could not generate a quiz.", questions: [] };
    }

    const questions = text
      .replace(/\r/g, "")
      .split(/\n\s*\n/)
      .map((block) => {
        const lines = block.trim().split("\n").map((l) => l.trim());

        const question = lines[0].replace(/^Q\d+\.\s*/, "");
        const options = lines
          .filter((l) => /^[A-D]\.\s/.test(l))
          .map((l) => ({ key: l[0], text: l.slice(3) }));

        const answer = (
          lines.find((l) => l.startsWith("Answer:")) || ""
        ).replace("Answer:", "").trim();

        return { question, options, answer };
      })
      .filter(
        (q) =>
          q.options.length === 4 &&
          ["A", "B", "C", "D"].includes(q.answer)
      );

    return {
      message: questions.length ? "" : "Could not read the generated questions.",
      questions,
    };
  };

  const handleGenerateQuiz = async () => {
    if (!quizTopic.trim()) {
      setQuizMessage("Please enter a topic first.");
      return;
    }

    setQuizLoading(true);
    setQuizMessage("");
    setQuizQuestions([]);
    setQuizAnswers({});
    setQuizSubmitted(false);

    try {
      const result = await generateQuiz(quizTopic.trim());
      setQuizMessage(result.message);
      setQuizQuestions(result.questions);
    } catch {
      setQuizMessage("Could not connect to the backend. Please try again.");
    } finally {
      setQuizLoading(false);
    }
  };
  
const startVideoGeneration = async () => {
  if (videoLoading) return;

  setVideoLoading(true);
  setVideoError("");
  setVideoStatus(null);
  setVideoJobId("");

  try {
    const params = new URLSearchParams();
    if (videoTopic.trim()) {
      params.set("topic", videoTopic.trim());
    }
    params.set("maxSlides", "6");

    const response = await fetch(
      `${API_BASE}/api/lecture/start?${params.toString()}`,
      { method: "POST" }
    );

    if (!response.ok) {
      throw new Error(`Video request failed (${response.status}).`);
    }

    const data = await response.json();

    if (!data.jobId) {
      throw new Error("Backend did not return a video job ID.");
    }

    setVideoJobId(data.jobId);
    setVideoStatus({
      state: data.state || "QUEUED",
      progress: 0,
      message: data.note || "Video generation queued...",
    });
  } catch (error) {
    setVideoError(
      error.message || "Could not connect to the video backend."
    );
    setVideoLoading(false);
  }
};
useEffect(() => {
  if (!videoJobId) return;

  let cancelled = false;
  let timer;

  const pollVideoStatus = async () => {
    try {
      const response = await fetch(
        `${API_BASE}/api/lecture/status/${videoJobId}`
      );

      if (!response.ok) {
        throw new Error("Unable to fetch video status.");
      }

      const data = await response.json();

      if (cancelled) return;

      setVideoStatus(data);

      if (data.state === "DONE" || data.state === "FAILED") {
        setVideoLoading(false);

        if (data.state === "FAILED") {
          setVideoError(data.error || "Video generation failed.");
        }

        return;
      }
    } catch (error) {
      if (!cancelled) {
        setVideoError(
          error.message || "Unable to check video status."
        );
        setVideoLoading(false);
        return;
      }
    }

    if (!cancelled) {
      timer = setTimeout(pollVideoStatus, 5000);
    }
  };

  pollVideoStatus();

  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}, [videoJobId]);


  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div style={styles.logoSection}>
          <div style={styles.logo}>E</div>

          <div>
            <h2 style={styles.brand}>EduSync AI</h2>
            <p style={styles.tagline}>Your learning workspace</p>
          </div>
        </div>
      </header>

      {!analyzed ? (
        <main style={styles.main}>
          <div style={styles.badge}>AI-POWERED LEARNING</div>

          <h1 style={styles.heading}>
            Learn according to your syllabus.
          </h1>

          <p style={styles.description}>
            Upload your syllabus, notes, or study material and let EduSync AI
            organize your learning journey.
          </p>

          <div style={styles.uploadCard}>
            <div style={styles.uploadIcon}>+</div>

            <h2 style={styles.cardTitle}>Add your learning files</h2>

            <p style={styles.cardText}>
              Upload multiple PDFs or images together.
            </p>

            <input
              ref={fileInput}
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleFiles}
              style={{ display: "none" }}
            />

            <button
              style={styles.addButton}
              onClick={() => fileInput.current.click()}
            >
              + Add Files
            </button>

            <p style={styles.supported}>
              PDF, JPG, JPEG, PNG
            </p>
          </div>

          {files.length > 0 && (
            <div style={styles.filesSection}>
              <div style={styles.filesHeader}>
                <h3 style={styles.filesTitle}>
                  Selected Files
                </h3>

                <span style={styles.fileCount}>
                  {files.length} {files.length === 1 ? "file" : "files"}
                </span>
              </div>

              <div style={styles.fileList}>
                {files.map((file, index) => (
                  <div style={styles.fileItem} key={`${file.name}-${index}`}>
                    <div style={styles.fileLeft}>
                      <div style={styles.fileIcon}>
                        {getFileType(file) === "PDF" ? "PDF" : "IMG"}
                      </div>

                      <div>
                        <p style={styles.fileName}>{file.name}</p>
                        <p style={styles.fileType}>
                          {getFileType(file)}
                        </p>
                      </div>
                    </div>

                    <button
                      style={styles.removeButton}
                      onClick={() => removeFile(index)}
                      aria-label={`Remove ${file.name}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <button
                style={styles.addMoreButton}
                onClick={() => fileInput.current.click()}
              >
                + Add More Files
              </button>

              <button
                style={{
                  ...styles.analyzeButton,
                  opacity: analyzing ? 0.7 : 1,
                }}
                onClick={analyzeFiles}
                disabled={analyzing}
              >
                {analyzing ? "Analyzing Files..." : "Analyze Files →"}
              </button>

              {analyzing && (
                <div style={styles.loadingBox}>
                  <div style={styles.spinner}></div>

                  <div>
                    <p style={styles.loadingTitle}>
                      Analyzing your files
                    </p>

                    <p style={styles.loadingText}>
                      EduSync AI is understanding your learning material...
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          <footer style={styles.footer}>
            <span>Built for smarter learning</span>
            <span>•</span>
            <span>EduSync AI</span>
          </footer>
        </main>
      ) : activeFeature === "askAI" ? (
        <main style={styles.analysisPage}>
          <button
            onClick={() => setActiveFeature("")}
            style={{ ...styles.cardLink, cursor: "pointer", border: "none", background: "transparent" }}
          >
            ← Back to learning space
          </button>

          <div style={styles.badge}>YOUR AI LEARNING ASSISTANT</div>
          <h1 style={styles.heading}>Study Assistant</h1>
          <p style={styles.description}>
            Understand your notes, ask questions, and learn at your own pace.
          </p>

          <section style={styles.chatCard}>
            <div style={styles.chatTopBar}>
              <div style={styles.modeTabs}>
                <button
                  type="button"
                  onClick={() => setMode("material")}
                  style={{ ...styles.modeTab, ...(mode === "material" ? styles.modeTabActive : {}) }}
                >
                  Study Material
                </button>
                <button
                  type="button"
                  onClick={() => setMode("general")}
                  style={{ ...styles.modeTab, ...(mode === "general" ? styles.modeTabActive : {}) }}
                >
                  General
                </button>
              </div>
              <p style={styles.modeHint}>
                {mode === "material" ? "Answers based on your uploaded notes" : "Ask any academic question"}
              </p>
              <div style={styles.notesStatus}>
                <span>{files.length > 0 ? "📄" : "📎"}</span>
                <span>
                  {files.length > 0 ? `Notes selected: ${files.map((file) => file.name).join(", ")}` : "No notes uploaded in this session"}
                </span>
              </div>
              {mode === "material" && files.length === 0 && (
                <p style={styles.notesWarning}>Upload your notes first to ask questions about your material.</p>
              )}
            </div>

            <div style={styles.chatMessages}>
              {chatMessages.length === 0 ? (
                <div style={styles.chatEmptyState}>
                  <div style={styles.chatEmptyIcon}>✦</div>
                  <h2 style={styles.chatEmptyTitle}>What would you like to learn?</h2>
                  <p style={styles.chatEmptyText}>Choose a question below or type your own.</p>
                  <div style={styles.exampleChips}>
                    {["Explain min-max normalization", "What are the five task primitives?", "Summarize Data Reduction"].map((example) => (
                      <button key={example} type="button" style={styles.exampleChip} onClick={() => setQuestion(example)}>
                        {example}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                chatMessages.map((message, index) => (
                  <div key={`${index}-${message.role}`} style={{ ...styles.messageRow, justifyContent: message.role === "user" ? "flex-end" : "flex-start" }}>
                    <div style={{ ...styles.messageBubble, ...(message.role === "user" ? styles.userBubble : styles.assistantBubble) }}>
                      {message.role === "assistant" ? (
                        <div style={styles.markdownBody}><ReactMarkdown>{message.content}</ReactMarkdown></div>
                      ) : message.content}
                    </div>
                  </div>
                ))
              )}
              {asking && (
                <div style={{ ...styles.messageRow, justifyContent: "flex-start" }}>
                  <div style={{ ...styles.messageBubble, ...styles.assistantBubble }}>
                    <strong>EduSync AI is thinking…</strong>
                    <p style={{ margin: "6px 0 0", color: "#77718a", fontSize: "13px" }}>This can take 1–2 minutes. Please keep this page open.</p>
                  </div>
                </div>
              )}
              {chatError && <p role="alert" style={styles.chatError}>{chatError}</p>}
            </div>

            <form style={styles.chatComposer} onSubmit={(event) => { event.preventDefault(); if (!asking) askAI(); }}>
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); if (!asking) askAI(); } }}
                placeholder={mode === "material" ? "Ask anything from your notes…" : "Ask any academic question…"}
                rows={2}
                style={styles.chatInput}
                aria-label="Your question"
              />
              <button type="submit" disabled={asking || !question.trim()} style={{ ...styles.sendButton, opacity: asking || !question.trim() ? 0.6 : 1 }}>
                {asking ? "Thinking…" : "Send ↑"}
              </button>
            </form>
            <p style={styles.composerFootnote}>Press Enter to send · Shift + Enter for a new line</p>
          </section>
          </main>
        
      ) : activeFeature === "quiz" ? (
        <main style={styles.analysisPage}>
          <button
            onClick={() => setActiveFeature("")}
            style={{
              ...styles.cardLink,
              cursor: "pointer",
              border: "none",
              background: "transparent",
            }}
          >
            ← Back to learning space
          </button>

          <div style={styles.badge}>PRACTICE YOUR KNOWLEDGE</div>
          <h1 style={styles.heading}>Quiz Time</h1>
          <p style={styles.description}>
            Enter a topic from your uploaded study material and test your understanding.
          </p>

          <section style={styles.chatCard}>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                handleGenerateQuiz();
              }}
            >
              <label htmlFor="quiz-topic">Topic or unit</label>
              <input
                id="quiz-topic"
                value={quizTopic}
                onChange={(event) => setQuizTopic(event.target.value)}
                placeholder="e.g. DBMS Normalization"
                style={styles.chatInput}
              />

              <button
                type="submit"
                disabled={quizLoading}
                style={styles.sendButton}
              >
                {quizLoading ? "Generating quiz..." : "Generate Quiz →"}
              </button>
            </form>

            {quizMessage && (
              <p role="status" style={styles.chatError}>
                {quizMessage}
              </p>
            )}

            {quizQuestions.length > 0 && (
              <div style={{ marginTop: 24 }}>
                {quizQuestions.map((q, index) => (
                  <div key={index} style={{ marginBottom: 24 }}>
                    <h3>
                      {index + 1}. {q.question}
                    </h3>

                    {q.options.map((option) => {
                      const selected = quizAnswers[index] === option.key;
                      const correct = q.answer === option.key;

                      let optionStyle = {
                        display: "block",
                        padding: 12,
                        margin: "8px 0",
                        border: "1px solid #ddd6f3",
                        borderRadius: 10,
                        cursor: quizSubmitted ? "default" : "pointer",
                      };

                      if (quizSubmitted && correct) {
                        optionStyle = {
                          ...optionStyle,
                          background: "#e4f7e9",
                          border: "1px solid #45a765",
                        };
                      } else if (quizSubmitted && selected && !correct) {
                        optionStyle = {
                          ...optionStyle,
                          background: "#fde8e8",
                          border: "1px solid #dc6262",
                        };
                      }

                      return (
                        <label key={option.key} style={optionStyle}>
                          <input
                            type="radio"
                            name={`quiz-${index}`}
                            value={option.key}
                            checked={selected}
                            disabled={quizSubmitted}
                            onChange={() =>
                              setQuizAnswers((previous) => ({
                                ...previous,
                                [index]: option.key,
                              }))
                            }
                          />{" "}
                          {option.key}. {option.text}
                        </label>
                      );
                    })}
                  </div>
                ))}

                {!quizSubmitted ? (
                  <button
                    type="button"
                    style={styles.sendButton}
                    onClick={() => setQuizSubmitted(true)}
                  >
                    Submit Quiz
                  </button>
                ) : (
                  <div>
                    <h2>
                      Your Score:{" "}
                      {quizQuestions.filter(
                        (q, index) => quizAnswers[index] === q.answer
                      ).length}{" "}
                      / {quizQuestions.length}
                    </h2>
                    <button
                      type="button"
                      style={styles.sendButton}
                      onClick={handleGenerateQuiz}
                    >
                      Try Again
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        </main>
           ) : activeFeature === "video" ? (
        <main style={styles.analysisPage}>
          <button
            onClick={() => setActiveFeature("")}
            style={{
              ...styles.cardLink,
              cursor: "pointer",
              border: "none",
              background: "transparent",
            }}
          >
            ← Back to learning space
          </button>

          <div style={styles.badge}>VIDEO LECTURE</div>

          <h1 style={styles.heading}>Generate your lecture</h1>

          <p style={styles.subheading}>
            Create a short, syllabus-aligned video lecture from your uploaded study material.
          </p>

          <div style={styles.card}>
            <label style={styles.label}>Lecture topic</label>

            <input
              type="text"
              value={videoTopic}
              onChange={(e) => setVideoTopic(e.target.value)}
              placeholder="e.g. Data reduction"
              disabled={videoLoading}
              style={styles.input}
            />

            <button
              type="button"
              onClick={startVideoGeneration}
              disabled={videoLoading || !videoTopic.trim()}
              style={{
                ...styles.sendButton,
                opacity: videoLoading || !videoTopic.trim() ? 0.6 : 1,
                cursor: videoLoading ? "not-allowed" : "pointer",
                marginTop: 16,
              }}
            >
              {videoLoading ? "Generating lecture..." : "Start Video Generation"}
            </button>

            {videoStatus && (
              <div style={{ marginTop: 24 }}>
                <p>
                  {videoStatus.message || "Processing your lecture..."}
                </p>

                <div
                  style={{
                    width: "100%",
                    height: 10,
                    background: "#e6e0f5",
                    borderRadius: 20,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(100, Math.max(0, Number(videoStatus.progress) || 0))}%`,
                      height: "100%",
                      background: "#7770d8",
                      transition: "width 0.4s ease",
                    }}
                  />
                </div>

                <p>
                  {Number(videoStatus.progress) || 0}% complete
                  {videoStatus.state ? ` · ${videoStatus.state}` : ""}
                </p>
              </div>
            )}

            {videoError && (
              <p style={{ color: "#c0392b", marginTop: 16 }}>
                {videoError}
              </p>
            )}

            {videoStatus?.state === "DONE" && videoJobId && (
              <video
                controls
                style={{
                  width: "100%",
                  marginTop: 24,
                  borderRadius: 12,
                }}
                src={`${API_BASE}/api/lecture/video/${videoJobId}`}
              >
                Your browser does not support video playback.
              </video>
            )}
          </div>
        </main>
      ) : (
        <main style={styles.analysisPage}>
          <div style={styles.badge}>ANALYSIS COMPLETE</div>
  

  <h1 style={styles.heading}>
    Your learning space is ready.
  </h1>

  <p style={styles.description}>
    Choose how you want to explore your learning material.
  </p>

  <div style={styles.analysisGrid}>

    <div
      style={styles.featureCard}
      onClick={() => setActiveFeature("askAI")}
    >
      <div style={styles.featureIcon}>⌕</div>

      <h2>Ask AI</h2>

      <p>
        Ask questions, understand your notes, get explanations,
        and clear your doubts with AI.
      </p>

      <span style={styles.cardLink}>
        Ask anything →
      </span>
    </div>

    <div
      style={styles.featureCard}
      onClick={() => setActiveFeature("quiz")}
    >
      <div style={styles.featureIcon}>✓</div>

      <h2>Quiz</h2>

      <p>
        Test your understanding with questions based on
        your selected unit or topic.
      </p>

      <span style={styles.cardLink}>
        Start quiz →
      </span>
    </div>

    <div
      style={styles.featureCardWide}
      onClick={() => setActiveFeature("video")}
    >
      <div style={styles.featureIcon}>▶</div>

      <h2>Video Lecture</h2>

      <p>
        Learn your selected topic through an AI-generated
        lecture with structured sections and captions.
      </p>

      <span style={styles.cardLink}>
        Start learning →
      </span>
    </div>

  </div>
</main>
      )}
    </div>
  )
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f5f2ff",
    color: "#29233d",
    fontFamily: "Inter, Arial, sans-serif",
  },

  header: {
    padding: "24px 7%",
    background: "rgba(255,255,255,0.75)",
    borderBottom: "1px solid #e8e2f7",
  },

  logoSection: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },

  logo: {
    width: "42px",
    height: "42px",
    borderRadius: "13px",
    background: "#7867c9",
    color: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "21px",
    fontWeight: "700",
  },

  brand: {
    margin: 0,
    fontSize: "19px",
  },

  tagline: {
    margin: "3px 0 0",
    fontSize: "12px",
    color: "#837c98",
  },

  main: {
    maxWidth: "850px",
    margin: "0 auto",
    padding: "75px 25px 40px",
    textAlign: "center",
  },

  badge: {
    display: "inline-block",
    padding: "8px 14px",
    borderRadius: "30px",
    background: "#e9e3ff",
    color: "#6b5bb7",
    fontSize: "11px",
    fontWeight: "700",
    letterSpacing: "1px",
  },

  heading: {
    fontSize: "44px",
    lineHeight: "1.15",
    margin: "20px 0 15px",
    fontWeight: "700",
  },

  description: {
    maxWidth: "620px",
    margin: "0 auto 40px",
    color: "#77718a",
    fontSize: "16px",
    lineHeight: "1.7",
  },

  uploadCard: {
    background: "white",
    border: "1px solid #e8e2f7",
    borderRadius: "24px",
    padding: "42px 30px",
    boxShadow: "0 15px 40px rgba(83, 67, 140, 0.08)",
  },

  uploadIcon: {
    width: "52px",
    height: "52px",
    margin: "0 auto 18px",
    borderRadius: "16px",
    background: "#eeeaff",
    color: "#7564c2",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "30px",
  },

  cardTitle: {
    margin: "0 0 8px",
    fontSize: "22px",
  },

  cardText: {
    margin: "0 0 24px",
    color: "#858095",
  },

  addButton: {
    border: "none",
    borderRadius: "12px",
    padding: "13px 25px",
    background: "#7867c9",
    color: "white",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
  },

  supported: {
    fontSize: "12px",
    color: "#aaa3b9",
    marginTop: "14px",
  },

  filesSection: {
    marginTop: "25px",
    textAlign: "left",
  },

  filesHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px",
  },

  filesTitle: {
    margin: 0,
    fontSize: "17px",
  },

  fileCount: {
    fontSize: "12px",
    color: "#837c98",
  },

  fileList: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },

  fileItem: {
    background: "white",
    border: "1px solid #e8e2f7",
    borderRadius: "14px",
    padding: "13px 15px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },

  fileLeft: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    minWidth: 0,
  },

  fileIcon: {
    minWidth: "42px",
    height: "42px",
    borderRadius: "11px",
    background: "#eeeaff",
    color: "#7160bd",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "10px",
    fontWeight: "700",
  },

  fileName: {
    margin: 0,
    fontSize: "14px",
    fontWeight: "600",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },

  fileType: {
    margin: "4px 0 0",
    fontSize: "11px",
    color: "#918ba0",
  },

  removeButton: {
    border: "none",
    background: "transparent",
    color: "#958da5",
    fontSize: "24px",
    cursor: "pointer",
    padding: "4px 8px",
  },

  addMoreButton: {
    width: "100%",
    marginTop: "14px",
    padding: "12px",
    borderRadius: "12px",
    border: "1px dashed #b9afd9",
    background: "#faf9ff",
    color: "#6d5bb8",
    fontWeight: "600",
    cursor: "pointer",
  },

  analyzeButton: {
    width: "100%",
    marginTop: "12px",
    padding: "14px",
    border: "none",
    borderRadius: "12px",
    background: "#7867c9",
    color: "white",
    fontSize: "15px",
    fontWeight: "700",
    cursor: "pointer",
  },

  loadingBox: {
    marginTop: "15px",
    padding: "16px",
    borderRadius: "14px",
    background: "#f7f4ff",
    display: "flex",
    alignItems: "center",
    gap: "13px",
  },

  spinner: {
    width: "22px",
    height: "22px",
    border: "3px solid #ddd6f4",
    borderTop: "3px solid #7867c9",
    borderRadius: "50%",
    animation: "spin 1s linear infinite",
  },

  loadingTitle: {
    margin: 0,
    fontSize: "14px",
    fontWeight: "700",
  },

  loadingText: {
    margin: "4px 0 0",
    fontSize: "12px",
    color: "#888197",
  },

  footer: {
    marginTop: "65px",
    display: "flex",
    justifyContent: "center",
    gap: "8px",
    color: "#aaa3b9",
    fontSize: "12px",
  },

  analysisPage: {
    maxWidth: "1000px",
    margin: "0 auto",
    padding: "65px 25px",
    textAlign: "center",
  },

  analysisGrid: {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "18px",
  marginTop: "40px",
  textAlign: "left",
},

featureCard: {
  background: "white",
  border: "1px solid #e8e2f7",
  borderRadius: "20px",
  padding: "30px",
  minHeight: "190px",
  boxShadow: "0 12px 30px rgba(83, 67, 140, 0.06)",
  cursor: "pointer",
  transition: "transform 0.2s ease, box-shadow 0.2s ease",
},

featureCardWide: {
  gridColumn: "1 / -1",
  background: "white",
  border: "1px solid #e8e2f7",
  borderRadius: "20px",
  padding: "30px",
  minHeight: "150px",
  boxShadow: "0 12px 30px rgba(83, 67, 140, 0.06)",
  cursor: "pointer",
},

featureIcon: {
  width: "42px",
  height: "42px",
  borderRadius: "12px",
  background: "#eeeaff",
  color: "#7160bd",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "20px",
  fontWeight: "700",
  marginBottom: "18px",
},

cardLink: {
  display: "block",
  marginTop: "18px",
  color: "#7160bd",
  fontSize: "13px",
  fontWeight: "600",
},

  chatCard: {
    maxWidth: "820px",
    margin: "28px auto 0",
    background: "#ffffff",
    border: "1px solid #e7e0f7",
    borderRadius: "22px",
    boxShadow: "0 18px 48px rgba(83, 67, 140, 0.10)",
    overflow: "hidden",
    textAlign: "left",
  },
  chatTopBar: { padding: "20px 22px 16px", borderBottom: "1px solid #eee9f8", background: "#fcfbff" },
  modeTabs: { display: "flex", gap: "6px", padding: "5px", borderRadius: "13px", background: "#f0edfa", width: "fit-content" },
  modeTab: { padding: "10px 15px", border: "none", borderRadius: "9px", background: "transparent", color: "#6e6685", fontWeight: "600", cursor: "pointer" },
  modeTabActive: { background: "#7867c9", color: "#ffffff", boxShadow: "0 3px 9px rgba(83, 67, 140, 0.18)" },
  modeHint: { margin: "10px 0 12px", color: "#7b748e", fontSize: "13px" },
  notesStatus: { display: "flex", gap: "8px", alignItems: "flex-start", padding: "10px 12px", borderRadius: "10px", background: "#f3f0ff", color: "#62558f", fontSize: "12px", overflowWrap: "anywhere" },
  notesWarning: { margin: "8px 0 0", color: "#a05a36", fontSize: "12px" },
  chatMessages: { minHeight: "300px", maxHeight: "470px", overflowY: "auto", padding: "22px", background: "#ffffff" },
  chatEmptyState: { textAlign: "center", padding: "24px 8px 30px" },
  chatEmptyIcon: { width: "42px", height: "42px", margin: "0 auto 12px", display: "grid", placeItems: "center", borderRadius: "14px", background: "#eeeaff", color: "#7867c9", fontSize: "23px" },
  chatEmptyTitle: { margin: "0 0 8px", color: "#302a43", fontSize: "20px" },
  chatEmptyText: { margin: "0 0 18px", color: "#837c98", fontSize: "13px" },
  exampleChips: { display: "flex", flexWrap: "wrap", gap: "9px", justifyContent: "center" },
  exampleChip: { border: "1px solid #ded7f3", borderRadius: "999px", padding: "9px 12px", background: "#ffffff", color: "#62558f", fontSize: "12px", cursor: "pointer" },
  messageRow: { display: "flex", margin: "0 0 16px" },
  messageBubble: { maxWidth: "86%", padding: "12px 15px", borderRadius: "16px", fontSize: "14px", lineHeight: 1.65, overflowWrap: "anywhere" },
  userBubble: { background: "#7867c9", color: "#ffffff", borderBottomRightRadius: "5px", whiteSpace: "pre-wrap" },
  assistantBubble: { background: "#f5f2ff", color: "#302a43", border: "1px solid #e9e3f8", borderBottomLeftRadius: "5px" },
  markdownBody: { overflowWrap: "anywhere" },
  chatError: { margin: "10px 0 0", padding: "10px 12px", borderRadius: "10px", background: "#fff0f2", color: "#b42345", fontSize: "13px" },
  chatComposer: { display: "flex", alignItems: "flex-end", gap: "10px", padding: "14px 16px 8px", borderTop: "1px solid #eee9f8", background: "#fcfbff" },
  chatInput: { flex: 1, minWidth: 0, resize: "vertical", minHeight: "48px", maxHeight: "140px", border: "1px solid #dcd4f1", borderRadius: "14px", padding: "13px 14px", fontFamily: "inherit", fontSize: "14px", outlineColor: "#7867c9", background: "#ffffff", color: "#302a43", boxSizing: "border-box" },
  sendButton: { border: "none", borderRadius: "12px", padding: "13px 17px", background: "#7867c9", color: "#ffffff", fontWeight: "700", cursor: "pointer", whiteSpace: "nowrap" },
  composerFootnote: { margin: "0", padding: "0 18px 13px", color: "#a19ab1", fontSize: "11px", textAlign: "right", background: "#fcfbff" },

  analysisCard: {
    background: "white",
    border: "1px solid #e8e2f7",
    borderRadius: "20px",
    padding: "25px",
    boxShadow: "0 12px 30px rgba(83, 67, 140, 0.06)",
  },

  analysisIcon: {
    fontSize: "11px",
    fontWeight: "700",
    color: "#7564c2",
    marginBottom: "18px",
  },
}

export default App