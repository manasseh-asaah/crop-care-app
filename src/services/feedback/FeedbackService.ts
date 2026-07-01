// Opt-in "was this correct?" capture. Nothing is stored without consent.

import type { DiagnosisResult, Scan, ScanFeedback } from '../../core/types';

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
  // Opt-in contribution of a whole scan (image + prediction) for the data flywheel.
  capture(scan: Scan): Promise<void>;
}
