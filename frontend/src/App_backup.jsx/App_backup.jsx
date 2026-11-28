import { useRef, useState } from "react"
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
  const [chatError, setChatError] = useState("")
  const [asking, setAsking] = useState(false)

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
  if (!question.trim()) {
    setChatError("Please type a question.")
    return
  }

  setAsking(true)
  setChatError("")
  setChatAnswer("Thinking... Please wait.")

  try {
    const body = new URLSearchParams({
      question: question.trim(),
      mode,
    })

    const start = await fetch(`${API_BASE}/api/chat/ask/start`, {
      method: "POST",
      body,
    })

    if (!start.ok) {
      throw new Error(`Request failed: ${start.status}`)
    }

    const result = await start.json()
    const jobId = result.jobId

    if (!jobId) {
      throw new Error("Backend did not return a job ID.")
    }

    while (true) {
      await new Promise(resolve => setTimeout(resolve, 4000))

      const response = await fetch(
        `${API_BASE}/api/chat/ask/status/${jobId}`
      )

      const data = await response.json()

      if (data.state === "DONE") {
        setChatAnswer(data.answer || "No answer received.")
        break
      }

      if (
        data.state === "FAILED" ||
        data.state === "NOT_FOUND" ||
        response.status === 404
      ) {
        throw new Error(
          data.error || "Job not found. Please try again."
        )
      }

      if (!response.ok) {
        throw new Error(`Status request failed: ${response.status}`)
      }

      setChatAnswer("Thinking... Please wait.")
    }
  } catch (error) {
    setChatAnswer("")
    setChatError(error.message || "Unable to connect to Ask AI.")
  } finally {
    setAsking(false)
  }
}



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

    <h1 style={styles.heading}>Ask AI</h1>

    <p style={styles.description}>
      Ask questions about your uploaded study material or switch to General Mode.
    </p>

    <div style={{ maxWidth: "700px", margin: "30px auto", textAlign: "left" }}>
      <label style={{ display: "block", marginBottom: "8px" }}>
        Question mode
      </label>

      <select
        value={mode}
        onChange={(e) => setMode(e.target.value)}
        style={{
          padding: "12px",
          width: "100%",
          borderRadius: "10px",
          border: "1px solid #d8d0f0",
          marginBottom: "16px"
        }}
      >
        <option value="material">Uploaded Study Material</option>
        <option value="general">General Mode</option>
      </select>

      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Type your question here..."
        rows={4}
        style={{
          padding: "14px",
          width: "100%",
          boxSizing: "border-box",
          borderRadius: "12px",
          border: "1px solid #d8d0f0",
          fontFamily: "inherit",
          resize: "vertical"
        }}
      />

      <button
        onClick={askAI}
        disabled={asking}
        style={{
          marginTop: "14px",
          padding: "12px 22px",
          border: "none",
          borderRadius: "10px",
          background: "#7770d8",
          color: "white",
          cursor: asking ? "wait" : "pointer",
          opacity: asking ? 0.7 : 1
        }}
      >
        {asking ? "Thinking..." : "Ask AI →"}
      </button>

      {chatError && (
        <p style={{ color: "#c0395b", marginTop: "16px" }}>
          {chatError}
        </p>
      )}

      {chatAnswer && (
        <div
          style={{
            marginTop: "20px",
            padding: "18px",
            borderRadius: "12px",
            background: "#f4f1ff",
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
            lineHeight: 1.7
          }}
        >
          <strong>AI Response</strong>
          <p>{chatAnswer}</p>
        </div>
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
      onClick={() => alert("Quiz will be connected when the backend is ready")}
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
      onClick={() =>
        alert("Video Lecture will be connected when the backend is ready")
      }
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