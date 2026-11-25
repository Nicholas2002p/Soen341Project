import { useEffect, useRef, useState } from 'react';
import { GetResumeFeedbackApi } from '../../utils/Api';

import './ResumeFeedback.scss';

export default function ResumeFeedback({ resumeId, token }) {
    const [feedback, setFeedback] = useState('');
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const request = useRef(null);

    useEffect(() => {
        return () => request.current?.abort();
    }, []);

    const handleFeedback = async () => {
        if (request.current) return;

        const controller = new AbortController();
        request.current = controller;

        setLoading(true);
        setErrorMessage('');
        setFeedback('');

        try {
            const result = await GetResumeFeedbackApi(
                resumeId,
                token,
                controller.signal
            );

            if (!controller.signal.aborted) {
                setFeedback(result);
            }

        } catch (error) {
            if (!controller.signal.aborted) {
                setErrorMessage(
                    error.message || 'Unable to generate resume feedback.'
                );
            }

        } finally {
            request.current = null;

            if (!controller.signal.aborted) {
                setLoading(false);
            }
        }
    };

    return (
        <section className="resume-feedback">

            <p className="resume-feedback-notice">
                Requesting feedback sends extracted resume text
                to Google Gemini. Review AI-generated suggestions
                before modifying your resume.
            </p>

            <button
                type="button"
                className="resume-feedback-button"
                disabled={loading}
                onClick={handleFeedback}
            >
                {loading
                    ? 'Generating feedback...'
                    : 'Get AI Feedback'}
            </button>

            {loading && (
                <p className="resume-feedback-loading" role="status">
                    Analyzing your resume. Please wait...
                </p>
            )}

            {errorMessage && (
                <p className="resume-feedback-error" role="alert">
                    {errorMessage}
                </p>
            )}

            {feedback && (
                <div className="resume-feedback-result" aria-live="polite">
                    <h3>AI Resume Feedback</h3>

                    <div className="resume-feedback-text">
                        {feedback}
                    </div>

                    <p className="resume-feedback-disclaimer">
                        AI-generated suggestions may contain inaccuracies.
                    </p>
                </div>
            )}

        </section>
    );
}