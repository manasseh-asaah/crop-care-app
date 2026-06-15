// Opt-in "was this correct?" capture. Nothing is stored without consent.

import type { DiagnosisResult, ScanFeedback } from '../../core/types';

export interface FeedbackSubmission {
  scanId: string;
  result: DiagnosisResult;
  feedback: ScanFeedback;
  imageUri?: string;
}

export interface FeedbackService {
  hasConsent(): Promise<boolean>;
  setConsent(consented: boolean): Promise<void>;
  submit(submission: FeedbackSubmission): Promise<void>;
}
