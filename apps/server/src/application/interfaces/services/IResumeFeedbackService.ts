export interface IResumeFeedbackService {
    generateFeedback(
        userId: number,
        resumeId: number
    ): Promise<string>;
}