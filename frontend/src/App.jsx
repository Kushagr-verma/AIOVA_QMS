import "./App.css";
import { useEffect, useState } from "react";

function App() {
  const [complaint, setComplaint] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // -----------------------------------------
  // LOAD COMPLAINT HISTORY
  // -----------------------------------------
  const loadComplaints = async () => {
    try {
      const response = await fetch("http://localhost:8000/complaints");

      if (!response.ok) {
        throw new Error(`Backend returned ${response.status}`);
      }

      const data = await response.json();
      setComplaints(data);
    } catch (error) {
      console.error("HISTORY ERROR:", error);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, []);

  // -----------------------------------------
  // ANALYZE TEXT COMPLAINT
  // -----------------------------------------
  const analyzeComplaint = async () => {
    if (!complaint.trim()) {
      alert("Please enter a complaint first.");
      return;
    }

    setLoading(true);
    setResult(null);
    setSelectedComplaint(null);

    try {
      const response = await fetch("http://localhost:8000/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          complaint: complaint,
        }),
      });

      if (!response.ok) {
        throw new Error(`Backend returned ${response.status}`);
      }

      const data = await response.json();

      console.log("BACKEND RESPONSE:", data);
      setResult(data);

      // Refresh database history
      await loadComplaints();
    } catch (error) {
      console.error("ANALYSIS ERROR:", error);
      alert("Could not connect to backend. Check the backend terminal.");
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------------------
  // ANALYZE PDF
  // -----------------------------------------
  const handleFileChange = async (event) => {
    const file = event.target.files[0];

    if (!file) {
      return;
    }

    if (file.type !== "application/pdf") {
      alert("Please select a PDF file.");
      return;
    }

    setSelectedFile(file);
    setComplaint("");
    setSelectedComplaint(null);
    setLoading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("http://localhost:8000/analyze-pdf", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Backend returned ${response.status}`);
      }

      const data = await response.json();

      console.log("PDF RESPONSE:", data);
      setResult(data);

      // Refresh database history
      await loadComplaints();
    } catch (error) {
      console.error("PDF ANALYSIS ERROR:", error);
      alert("Could not analyze the PDF. Check the backend terminal.");
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------------------
  // CLEAR CURRENT ANALYSIS
  // -----------------------------------------
  const clearComplaint = () => {
    setComplaint("");
    setSelectedFile(null);
    setSelectedComplaint(null);
    setResult(null);
    setLoading(false);

    const fileInput = document.getElementById("pdf-upload");

    if (fileInput) {
      fileInput.value = "";
    }
  };

  // -----------------------------------------
  // VIEW PREVIOUS COMPLAINT
  // -----------------------------------------
  const viewComplaint = (item) => {
    setSelectedComplaint(item);

    setResult({
      extracted_info: item.extracted_info,
      completeness: item.completeness,
      risk_assessment: item.risk_assessment,
    });

    setComplaint("");
    setSelectedFile(null);
    setLoading(false);

    const fileInput = document.getElementById("pdf-upload");

    if (fileInput) {
      fileInput.value = "";
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // -----------------------------------------
  // UPDATE COMPLAINT STATUS
  // -----------------------------------------
  const updateComplaintStatus = async (newStatus) => {
    if (!selectedComplaint) {
      return;
    }

    setUpdatingStatus(true);

    try {
      const response = await fetch(
        `http://localhost:8000/complaints/${selectedComplaint.id}/status?status=${encodeURIComponent(
          newStatus
        )}`,
        {
          method: "PUT",
        }
      );

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || `Backend returned ${response.status}`);
      }

      // Update selected complaint immediately
      setSelectedComplaint((previous) => ({
        ...previous,
        status: data.status,
      }));

      // Update complaint in database history UI
      setComplaints((previousComplaints) =>
        previousComplaints.map((item) =>
          item.id === selectedComplaint.id
            ? {
                ...item,
                status: data.status,
              }
            : item
        )
      );

      console.log("STATUS UPDATED:", data);
    } catch (error) {
      console.error("STATUS UPDATE ERROR:", error);
      alert("Could not update complaint status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  // -----------------------------------------
  // RETURN TO CURRENT ANALYSIS
  // -----------------------------------------
  const returnToCurrentAnalysis = () => {
    setSelectedComplaint(null);
    setResult(null);
    setComplaint("");
    setSelectedFile(null);

    const fileInput = document.getElementById("pdf-upload");

    if (fileInput) {
      fileInput.value = "";
    }
  };

  return (
    <div className="app">

      {/* =========================================
          HEADER
      ========================================= */}
      <header className="header">
        <div className="header-content">

          <div>
            <h1>AIVOA QMS</h1>

            <p>
              AI-Powered Customer Complaint Management
            </p>
          </div>

          <div className="system-status">
            <span className="status-dot"></span>
            System Online
          </div>

        </div>
      </header>


      {/* =========================================
          MAIN CONTENT
      ========================================= */}
      <main className="container">

        {/* =========================================
            COMPLAINT MANAGEMENT
        ========================================= */}
        <section className="card complaint-card">

          <div className="card-header">

            <span className="section-label">
              COMPLAINT MANAGEMENT
            </span>

            <h2>
              Log Customer Complaint
            </h2>

          </div>

          <p className="description">
            Enter a customer complaint or upload a complaint document
            for AI analysis.
          </p>

          <label htmlFor="complaint">
            Complaint Details
          </label>

          <textarea
            id="complaint"
            value={complaint}
            onChange={(e) => {
              setComplaint(e.target.value);
              setSelectedFile(null);
              setSelectedComplaint(null);
            }}
            placeholder="Enter customer complaint here..."
          />

          <div className="actions">

            <button
              className="primary-button"
              onClick={analyzeComplaint}
              disabled={loading}
            >
              {loading ? "Analyzing..." : "Analyze Complaint"}
            </button>

            <input
              type="file"
              id="pdf-upload"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              hidden
            />

            <label
              htmlFor="pdf-upload"
              className="secondary-button"
            >
              Upload PDF
            </label>

            {(complaint || selectedFile || result) && (
              <button
                className="clear-button"
                onClick={clearComplaint}
                disabled={loading}
              >
                Clear
              </button>
            )}

          </div>

          {selectedFile && (
            <div className="selected-file">

              <span className="file-icon">
                PDF
              </span>

              <div>
                <strong>
                  {selectedFile.name}
                </strong>

                <small>
                  PDF document selected for analysis
                </small>
              </div>

            </div>
          )}

        </section>


        {/* =========================================
            AI COPILOT
        ========================================= */}
        <section className="card result-card">

          <div className="card-header">

            <span className="section-label">
              AI COPILOT
            </span>

            <h2>
              {selectedComplaint
                ? "Previous Risk Assessment"
                : "Risk Assessment"}
            </h2>

            {result && (
              <span className="analysis-badge">
                {selectedComplaint
                  ? "Previous Analysis"
                  : "Analysis Complete"}
              </span>
            )}

          </div>


          {/* =========================================
              PREVIOUS COMPLAINT INFORMATION
          ========================================= */}
          {selectedComplaint && (
            <div className="selected-history-info">

              <div className="history-detail-heading">

                <div>

                  <span className="history-detail-label">
                    SAVED COMPLAINT
                  </span>

                  <h3>
                    Complaint #{selectedComplaint.id}
                  </h3>

                </div>

                <span
                  className={`source-badge ${
                    selectedComplaint.source
                  }`}
                >
                  {selectedComplaint.source === "pdf"
                    ? "PDF Document"
                    : "Text Complaint"}
                </span>

              </div>


              {/* RISK + STATUS + SOURCE */}
              <div className="history-detail-meta">

                <div>
                  <span>
                    Source
                  </span>

                  <strong>
                    {selectedComplaint.source === "pdf"
                      ? "PDF Document"
                      : "Text Complaint"}
                  </strong>
                </div>


                <div>
                  <span>
                    Risk Level
                  </span>

                  <strong>
                    {selectedComplaint.risk_level || "Medium"}
                  </strong>
                </div>


                <div>
                  <span>
                    Status
                  </span>

                  <select
                    value={selectedComplaint.status || "New"}
                    onChange={(e) =>
                      updateComplaintStatus(e.target.value)
                    }
                    disabled={updatingStatus}
                  >
                    <option value="New">
                      New
                    </option>

                    <option value="Under Review">
                      Under Review
                    </option>

                    <option value="Closed">
                      Closed
                    </option>
                  </select>
                </div>


                <div>
                  <span>
                    Date & Time
                  </span>

                  <strong>
                    {new Date(
                      selectedComplaint.created_at
                    ).toLocaleString()}
                  </strong>
                </div>

              </div>


              <div className="history-detail-actions">

                <span>
                  {updatingStatus
                    ? "Updating complaint status..."
                    : "Viewing a previously stored QMS analysis."}
                </span>

                <button
                  className="back-button"
                  onClick={returnToCurrentAnalysis}
                  disabled={updatingStatus}
                >
                  Back to Current Analysis
                </button>

              </div>

            </div>
          )}


          {/* =========================================
              EMPTY STATE
          ========================================= */}
          {!result && !loading && (
            <div className="empty-state">

              <div className="empty-icon">
                AI
              </div>

              <h3>
                AI analysis will appear here
              </h3>

              <p>
                Submit a customer complaint to generate extracted
                information, completeness checks and risk assessment.
              </p>

            </div>
          )}


          {/* =========================================
              LOADING STATE
          ========================================= */}
          {loading && (
            <div className="empty-state">

              <div className="loading-spinner"></div>

              <h3>
                Analyzing complaint...
              </h3>

              <p>
                AI is processing the complaint and preparing
                the assessment.
              </p>

            </div>
          )}


          {/* results */}
          {result && !loading && (
            <div className="result">
              <div className="result-section">
  <div className="result-title">
    <span className="result-number">01</span>
    <h3>Risk Level</h3>
  </div>

  <p className="risk-level">
    {result.risk_level || "Medium"}
  </p>
</div>

              {/*extracted info*/}
              <div className="result-section">

                <div className="result-title">

                  <span className="result-number">
                    02
                  </span>

                  <h3>
                    Extracted Information
                  </h3>

                </div>

                <pre>
                  {result.extracted_info}
                </pre>

              </div>


              {/* -----------------------------------------
                  COMPLETENESS
              ----------------------------------------- */}
              <div className="result-section">

                <div className="result-title">

                  <span className="result-number">
                    03
                  </span>

                  <h3>
                    Completeness Check
                  </h3>

                </div>

                <pre>
                  {result.completeness}
                </pre>

              </div>


              {/* risk assessment */}
              <div className="result-section">

                <div className="result-title">

                  <span className="result-number">
                    04
                  </span>

                  <h3>
                    Risk Assessment
                  </h3>

                </div>

                <pre>
                  {result.risk_assessment}
                </pre>

              </div>

            </div>
          )}

        </section>

      </main>


      {/* =========================================
          DATABASE HISTORY
      ========================================= */}
      <section className="history-section">

        <div className="history-card">

          <div className="history-header">

            <div>

              <span className="section-label">
                DATABASE
              </span>

              <h2>
                Recent Complaints
              </h2>

              <p>
                Previously analyzed complaints stored in the QMS database.
              </p>

            </div>

            <button
              className="refresh-button"
              onClick={loadComplaints}
            >
              Refresh
            </button>

          </div>


          {/* =========================================
              EMPTY DATABASE
          ========================================= */}
          {complaints.length === 0 ? (

            <div className="history-empty">

              <div className="history-empty-icon">
                DB
              </div>

              <h3>
                No complaints yet
              </h3>

              <p>
                Analyzed complaints will appear here automatically.
              </p>

            </div>

          ) : (

            <div className="history-list">

              {complaints.map((item) => (

                <div
                  className="history-item"
                  key={item.id}
                >

                  <div className="history-main">

                    <div className="history-top">

                      <span className="complaint-id">
                        Complaint #{item.id}
                      </span>

                      <span
                        className={`source-badge ${
                          item.source
                        }`}
                      >
                        {item.source === "pdf"
                          ? "PDF Document"
                          : "Text Complaint"}
                      </span>

                      <span className="risk-level-badge">
                        {item.risk_level || "Medium"} Risk
                      </span>

                      <span className="status-badge">
                        {item.status || "New"}
                      </span>

                    </div>


                    <p className="history-preview">
                      {item.complaint_text.length > 180
                        ? `${item.complaint_text.substring(
                            0,
                            180
                          )}...`
                        : item.complaint_text}
                    </p>

                  </div>


                  <div className="history-side">

                    <div className="history-date">
                      {new Date(
                        item.created_at
                      ).toLocaleString()}
                    </div>

                    <button
                      className="view-button"
                      onClick={() => viewComplaint(item)}
                    >
                      View Details
                    </button>

                  </div>

                </div>

              ))}

            </div>

          )}

        </div>

      </section>


      {/* =========================================
          FOOTER
      ========================================= */}
      <footer>

        <p>
          AIVOA QMS • AI-assisted pharmaceutical complaint analysis
        </p>

      </footer>

    </div>
  );
}

export default App;