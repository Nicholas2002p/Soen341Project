import { prisma } from './prisma/prisma.js';
import { PrismaUserRepository } from './repositories/PrismaUserRepository.js';
import { PrismaSessionRepository } from './repositories/PrismaSessionRepository.js';
import { PrismaResumeRepository } from './repositories/PrismaResumeRepository.js';
import { PrismaApplicationRepository } from './repositories/PrismaApplicationRepository.js';
import { BcryptPasswordHasher } from './security/BcryptPasswordHasher.js';
import { SessionTokenGenerator } from '../infrastructure/security/SessionTokenGenerator.js';
import { UserService } from '../application/services/UserService.js';
import { AuthService } from '../application/services/AuthService.js';
import { PrismaProfileRepository } from './repositories/PrismaProfileRepository.js';
import { PrismaSaltRepository } from './repositories/PrismaSaltRepository.js';
import { ProfileService } from '../application/services/ProfileService.js';
import { ResumeService } from '../application/services/ResumeService.js';
import { ApplicationService } from '../application/services/ApplicationService.js';
import { PrismaCompanyRepository } from './repositories/PrismaCompanyRepository.js';
import { CompanyService } from '../application/services/CompanyService.js';
import { GoogleTokenVerifier } from './security/GoogleTokenVerifier.js';
import { LocalFileStorage } from './storage/LocalFileStorage.js';
import { SupabaseFileStorage } from './storage/SupabaseFileStorage.js';
import { LocalProfileImageStorage } from './storage/LocalProfileImageStorage.js';
import { SupabaseProfileImageStorage } from './storage/SupabaseProfileImageStorage.js';
import path from 'node:path';
import { PrismaJobRepository } from './repositories/PrismaJobRepository.js';
import { JobService } from '../application/services/JobService.js';
import { PrismaSavedJobRepository } from './repositories/PrismaSavedJobRepository.js';
import { SavedJobService } from '../application/services/SavedJobService.js';
import { PdfTextExtractionService } from '../application/services/PdfTextExtractionService.js';
import { GeminiAiService } from './ai/GeminiAiService.js';
import { notificationService } from '../application/services/NotificationService.js';
import { ResumeFeedbackService } from '../application/services/ResumeFeedbackService.js';
import { ResumeAnalysisService } from '../application/services/ResumeAnalysisService.js';
import { JobMatchingService } from '../application/services/JobMatchingService.js';
import { AutoApplyService } from '../application/services/AutoApplyService.js';
import { PrismaPasswordResetTokenRepository } from './repositories/PrismaPasswordResetTokenRepository.js';
import { FileEmailTemplateLoader } from './email/FileEmailTemplateLoader.js';
import { SendGridEmailService } from './email/SendGridEmailService.js';
import { NoopEmailService } from './email/NoopEmailService.js';
import { emailConfig } from './email/emailConfig.js';
import { PrismaUserPreferenceRepository } from './repositories/PrismaUserPreferenceRepository.js';
import { UserPreferenceService } from '../application/services/UserPreferenceService.js';

// Initialize repositories, services, and other dependencies
const userRepository = new PrismaUserRepository(prisma);
const sessionRepository = new PrismaSessionRepository();
const passwordHasher = new BcryptPasswordHasher();
const sessionTokenGenerator = new SessionTokenGenerator();
const passwordResetTokenRepository = new PrismaPasswordResetTokenRepository();
const emailService = process.env.NODE_ENV !== 'test'
  && process.env.SENDGRID_API_KEY
  && emailConfig.from
  ? new SendGridEmailService(new FileEmailTemplateLoader(emailConfig.templatesDirectory, emailConfig.templateExtension), emailConfig.from)
  : new NoopEmailService();
const saltRepository = new PrismaSaltRepository(prisma);
const resumeRepository = new PrismaResumeRepository(prisma);
const localStorage = process.env.NODE_ENV === 'test';
const resumeStorage = localStorage
  ? new LocalFileStorage(process.env.RESUME_UPLOAD_DIR ?? 'uploads/resumes')
  : new SupabaseFileStorage('resumes');
const profileImageStorage = localStorage
  ? new LocalProfileImageStorage(path.resolve(process.cwd(), 'uploads', 'profile-pictures'))
  : new SupabaseProfileImageStorage();
const companyRepository = new PrismaCompanyRepository(prisma);
const companyService = new CompanyService(companyRepository);
const googleTokenVerifier = new GoogleTokenVerifier(process.env.GOOGLE_CLIENT_ID ?? '');
const profileRepository = new PrismaProfileRepository(prisma);
const jobRepository = new PrismaJobRepository(prisma);
const jobService = new JobService(jobRepository);
const applicationRepository = new PrismaApplicationRepository(prisma);
const userPreferenceRepository = new PrismaUserPreferenceRepository(prisma);
const userPreferenceService = new UserPreferenceService(userPreferenceRepository);
notificationService.setPreferenceService(userPreferenceService);

const userService = new UserService(userRepository);
const authService = new AuthService(
  userRepository,
  sessionRepository,
  passwordHasher,
  sessionTokenGenerator,
  saltRepository,
  googleTokenVerifier,
  profileRepository,
  undefined,
  passwordResetTokenRepository,
  emailService,
);
const profileService = new ProfileService(profileRepository, userRepository);
const resumeService = new ResumeService(resumeRepository, resumeStorage);
const applicationService = new ApplicationService(applicationRepository, resumeRepository, notificationService, resumeService);
const savedJobRepository = new PrismaSavedJobRepository(prisma);
const pdfTextExtractionService = new PdfTextExtractionService();
const aiService = new GeminiAiService();
const savedJobService = new SavedJobService(savedJobRepository, jobRepository, notificationService);
const resumeAnalysisService = new ResumeAnalysisService(aiService);
const jobMatchingService = new JobMatchingService(aiService);
const autoApplyService = new AutoApplyService(
  resumeService,
  pdfTextExtractionService,
  resumeAnalysisService,
  jobService,
  jobMatchingService,
  applicationService,
);

const resumeFeedbackService = new ResumeFeedbackService(
    resumeService,
    pdfTextExtractionService,
    aiService,
    resumeRepository
);

// Export the initialized services for use in other parts of the application
export {
  userService,
  authService,
  profileService,
  resumeService,
  companyService,
  applicationService,
  profileImageStorage,
  jobService,
  savedJobService,
  pdfTextExtractionService,
  aiService,
  notificationService,
  resumeFeedbackService,
  autoApplyService,
  userPreferenceService,
};