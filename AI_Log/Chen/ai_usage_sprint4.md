Task ID/Title: Help style my component

Chat Link or Prompt/Response:

```javascript
import { useEffect, useRef, useState } from 'react';

import {
    GetResumeFeedbackApi,
    GenerateResumeFeedbackApi,
} from '../../utils/Api';

import './ResumeFeedback.scss';

export default function ResumeFeedback({ resumeId, token }) {

    const [feedback, setFeedback] = useState(null);
    const [generatedAt, setGeneratedAt] = useState(null);

    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);

    const [errorMessage, setErrorMessage] = useState('');

    const generationRequest = useRef(null);

    useEffect(() => {
        const controller = new AbortController();

        const loadFeedback = async () => {
            setLoading(true);
            setErrorMessage('');
            setFeedback(null);
            setGeneratedAt(null);

            try {
                const result = await GetResumeFeedbackApi(
                    resumeId,
                    token,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                setFeedback(result.feedback);
                setGeneratedAt(result.generatedAt);

            } catch (error) {
                if (controller.signal.aborted) return;

                setErrorMessage(error.message);

            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        loadFeedback();

        return () => {
            controller.abort();
            generationRequest.current?.abort();
            generationRequest.current = null;
        };
    }, [resumeId, token]);

    const handleFeedback = async () => {
        if (loading || generationRequest.current) return;

        const controller = new AbortController();
        generationRequest.current = controller;

        setGenerating(true);
        setErrorMessage('');

        try {
            const result = await GenerateResumeFeedbackApi(
                resumeId,
                token,
                controller.signal
            );

            if (!controller.signal.aborted) {
                setFeedback(result.feedback);
                setGeneratedAt(result.generatedAt);
            }

        } catch (error) {
            if (!controller.signal.aborted) {
                setErrorMessage(error.message);
            }

        } finally {
            if (generationRequest.current === controller) {
                generationRequest.current = null;
                setGenerating(false);
            }
        }
    };

    return (
        <section className="resume-feedback">

            <h3>AI Resume Feedback</h3>

            <p className="resume-feedback-notice">
                Requesting feedback sends extracted resume text
                to Google Gemini.
            </p>

            {loading ? (
                <p role="status">
                    Loading saved feedback...
                </p>
            ) : (
                <>

                    {generatedAt && (
                        <p className="resume-feedback-date">
                            Last generated:{' '}
                            {new Date(generatedAt).toLocaleString()}
                        </p>
                    )}

                    <button
                        type="button"
                        className="resume-feedback-button"
                        disabled={generating}
                        onClick={handleFeedback}
                    >
                        {generating
                            ? 'Generating feedback...'
                            : feedback
                                ? 'Regenerate Feedback'
                                : 'Generate AI Feedback'}
                    </button>

                    {generating && (
                        <p
                            className="resume-feedback-loading"
                            role="status"
                        >
                            Analyzing your resume...
                        </p>
                    )}

                    {errorMessage && (
                        <p
                            className="resume-feedback-error"
                            role="alert"
                        >
                            {errorMessage}

                            {feedback && (
                                <> Previous feedback has been retained.</>
                            )}
                        </p>
                    )}

                    {feedback && (
                        <div
                            className="resume-feedback-result"
                            aria-live="polite"
                        >
                            <div className="resume-feedback-text">
                                {feedback}
                            </div>

                            <p className="resume-feedback-disclaimer">
                                AI-generated suggestions may contain
                                inaccuracies. Review them before making
                                changes to your resume.
                            </p>
                        </div>
                    )}

                </>
            )}

        </section>
    );
}
```

Here is my react component for an AI resume feedback, help me style this creating a scss file

AI-Suggested Content: Gave me a suggestion of scss

Validation: I pasted it and made sure it was okay

Decision: modified before use

Reflection: AI can help styling

Responsible Person: Yun Chen Qian
