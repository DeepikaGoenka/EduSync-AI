import { useState } from "react"

function Onboarding({ onComplete }) {
  const [name, setName] = useState("")
  const [course, setCourse] = useState("")
  const [semester, setSemester] = useState("")
  const [studyTime, setStudyTime] = useState("")

  const handleSubmit = () => {
    onComplete({
      name,
      course,
      semester,
      studyTime
    })
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        <header style={styles.header}>
          <div style={styles.logo}>EduSync 🎓</div>
          <div style={styles.step}>Step 1 of 1</div>
        </header>

        <main style={styles.main}>

          <div style={styles.icon}>👋</div>

          <h1 style={styles.title}>
            Let's personalize your learning
          </h1>

          <p style={styles.subtitle}>
            Tell us a little about yourself so EduSync can create
            a learning experience that fits you.
          </p>

          {/* Name */}
          <div style={styles.field}>
            <label>Your Name</label>
            <input
              style={styles.input}
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          {/* Course */}
          <div style={styles.field}>
            <label>Course</label>
            <select
              style={styles.input}
              value={course}
              onChange={(e) => setCourse(e.target.value)}
            >
              <option value="">Select your course</option>
              <option value="MCA">MCA</option>
              <option value="BCA">BCA</option>
              <option value="B.Tech">B.Tech</option>
              <option value="M.Tech">M.Tech</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Semester */}
          <div style={styles.field}>
            <label>Semester</label>
            <select
              style={styles.input}
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            >
              <option value="">Select semester</option>
              <option value="1">Semester 1</option>
              <option value="2">Semester 2</option>
              <option value="3">Semester 3</option>
              <option value="4">Semester 4</option>
              <option value="5">Semester 5</option>
              <option value="6">Semester 6</option>
            </select>
          </div>

          {/* Study Time */}
          <div style={styles.field}>
            <label>Daily Study Time</label>

            <div style={styles.options}>

              <button
                style={{
                  ...styles.option,
                  ...(studyTime === "1–2 hrs" ? styles.selectedOption : {})
                }}
                onClick={() => setStudyTime("1–2 hrs")}
              >
                🌱 1–2 hrs
              </button>

              <button
                style={{
                  ...styles.option,
                  ...(studyTime === "2–4 hrs" ? styles.selectedOption : {})
                }}
                onClick={() => setStudyTime("2–4 hrs")}
              >
                📚 2–4 hrs
              </button>

              <button
                style={{
                  ...styles.option,
                  ...(studyTime === "4+ hrs" ? styles.selectedOption : {})
                }}
                onClick={() => setStudyTime("4+ hrs")}
              >
                🚀 4+ hrs
              </button>

            </div>
          </div>

          <button
            style={styles.continueButton}
            onClick={handleSubmit}
          >
            Create My Learning Space →
          </button>

          <p style={styles.note}>
            You can change these preferences later.
          </p>

        </main>
      </div>
    </div>
  )
}

const styles = {

  page: {
    minHeight: "100vh",
    background: "#f7f8ff",
    fontFamily: "Arial, sans-serif",
    color: "#20233f"
  },

  container: {
    maxWidth: "900px",
    margin: "auto",
    padding: "35px 30px"
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center"
  },

  logo: {
    fontSize: "25px",
    fontWeight: "bold"
  },

  step: {
    color: "#777",
    fontSize: "14px"
  },

  main: {
    maxWidth: "600px",
    margin: "55px auto",
    background: "white",
    padding: "45px",
    borderRadius: "25px",
    boxShadow: "0 15px 45px rgba(70,70,130,0.10)"
  },

  icon: {
    fontSize: "40px",
    marginBottom: "10px"
  },

  title: {
    fontSize: "36px",
    lineHeight: "1.2",
    marginTop: "15px",
    marginBottom: "18px"
  },

  subtitle: {
    color: "#777",
    lineHeight: "1.7",
    marginTop: "0",
    marginBottom: "35px"
  },

  field: {
    marginBottom: "22px"
  },

  input: {
    width: "100%",
    padding: "14px",
    marginTop: "8px",
    border: "1px solid #ddd",
    borderRadius: "10px",
    fontSize: "15px",
    boxSizing: "border-box",
    background: "white"
  },

  options: {
    display: "flex",
    gap: "12px",
    marginTop: "10px"
  },

  option: {
    flex: 1,
    padding: "13px",
    background: "#f5f5ff",
    border: "1px solid #ddd",
    borderRadius: "10px",
    cursor: "pointer"
  },

  selectedOption: {
    background: "#e9e9ff",
    border: "2px solid #5b5ce2"
  },

  continueButton: {
    width: "100%",
    marginTop: "10px",
    padding: "16px",
    border: "none",
    borderRadius: "11px",
    background: "#5b5ce2",
    color: "white",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer"
  },

  note: {
    textAlign: "center",
    color: "#999",
    fontSize: "13px",
    marginTop: "18px"
  }
}

export default Onboarding