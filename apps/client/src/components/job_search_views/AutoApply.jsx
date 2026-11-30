import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Sparkles } from "lucide-react";
import { useAuth } from "../../utils/Auth";
import { AutoApplyApi, GetResumesApi } from "../../utils/Api";
import "./AutoApply.scss";

/**
 * Button in the navigation bar that opens a side panel, like the notification center.
 * In the panel a job seeker picks one of their PDF resumes and lets the AI apply to the open jobs that match it.
 */
export default function AutoApply() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [resumes, setResumes] = useState([]);
  const [resumeId, setResumeId] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState(null);

  // Close the panel with the Escape key, like the notification center
  useEffect(() => {
    if (!open) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  // Only job seekers can apply to jobs
  if (!token || user?.role !== "jobseeker") {
    return null;
  }

  // Load the resumes each time the panel opens, so a resume uploaded in the meantime shows up.
  // Only PDF files can be read by the AI.
  const openPanel = async () => {
    setOpen(true);
    setErrorMessage("");

    const allResumes = await GetResumesApi(setErrorMessage, token);
    const pdfResumes = allResumes.filter((resume) => resume.fileType === "pdf");
    setResumes(pdfResumes);

    // Keep the selected resume if it still exists, otherwise select the first one
    setResumeId((current) =>
      pdfResumes.some((resume) => String(resume.id) === current) ? current : String(pdfResumes[0]?.id ?? ""),
    );
  };

  const handleAutoApply = async () => {
    setLoading(true);
    setErrorMessage("");
    setResult(null);

    const { result: autoApplyResult, error } = await AutoApplyApi(resumeId, token);

    if (error) {
      setErrorMessage(error);
    } else {
      setResult(autoApplyResult);
    }

    setLoading(false);
  };

  const openHistory = () => {
    setOpen(false);
    navigate("/history");
  };

  return (
    <>
      <button
        type="button"
        className="auto-apply-button"
        onClick={() => void openPanel()}
        aria-label="Auto apply with AI"
        aria-expanded={open}
        title="Auto apply with AI"
      >
        <Sparkles aria-hidden="true" />
      </button>

      {open && (
        <aside className="auto-apply-sidebar" aria-label="Auto apply with AI">
          <header className="auto-apply-sidebar-header">
            <h2>Auto apply with AI</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close auto apply" title="Close">
              &times;
            </button>
          </header>

          <div className="auto-apply-content">
            <p>The AI compares your resume with the open jobs and applies to the ones that match it best (score of 70 or more, up to 10 jobs).</p>

            {resumes.length === 0 ? (
              <p>Upload a PDF resume on your profile to use auto apply.</p>
            ) : (
              <div className="auto-apply-controls">
                <label htmlFor="auto-apply-resume">Resume:</label>
                <select id="auto-apply-resume" value={resumeId} onChange={(e) => setResumeId(e.target.value)} disabled={loading}>
                  {resumes.map((resume) => (
                    <option key={resume.id} value={resume.id}>{resume.fileName}</option>
                  ))}
                </select>
                <button type="button" className="auto-apply-start" onClick={() => void handleAutoApply()} disabled={loading || !resumeId}>
                  {loading ? "Applying..." : "Auto apply"}
                </button>
              </div>
            )}

            {loading && <p className="auto-apply-status">The AI is reviewing the open jobs, this can take up to 30 seconds.</p>}
            {errorMessage && <p className="auto-apply-status auto-apply-error" role="alert">{errorMessage}</p>}

            {result && (
              <div className="auto-apply-result">
                <p>Reviewed {result.reviewedJobCount} open jobs and applied to {result.appliedCount}.</p>
                {result.applied.length > 0 && (
                  <ul>
                    {result.applied.map((job) => (
                      <li key={job.applicationId}>
                        <strong>{job.title}</strong> at {job.companyName} (score {job.score})
                        <span>{job.reason}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <button type="button" className="auto-apply-start" onClick={openHistory}>See my applications</button>
              </div>
            )}
          </div>
        </aside>
      )}
    </>
  );
}