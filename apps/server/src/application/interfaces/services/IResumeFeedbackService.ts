import type { ResumeFeedback } from '../../../domain/entities/ResumeFeedback.js';

export interface IResumeFeedbackService {
    generateFeedback(userId: number, resumeId: number): Promise<ResumeFeedback>;

    getFeedback(userId: number, resumeId: number): Promise<ResumeFeedback>;

}