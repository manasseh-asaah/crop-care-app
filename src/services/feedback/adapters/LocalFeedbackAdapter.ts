// Local-only feedback: records the verdict on the scan row in SQLite. Image +
// cloud capture (and the consent gate that guards them) arrive with sync later.

import AsyncStorage from '@react-native-async-storage/async-storage';

import { setScanFeedback } from '../../../lib/db';
import type { FeedbackService, FeedbackSubmission } from '../FeedbackService';

const CONSENT_KEY = 'feedback.consent';

export class LocalFeedbackAdapter implements FeedbackService {
  async hasConsent(): Promise<boolean> {
    return (await AsyncStorage.getItem(CONSENT_KEY)) === 'true';
  }

  async setConsent(consented: boolean): Promise<void> {
    await AsyncStorage.setItem(CONSENT_KEY, consented ? 'true' : 'false');
  }

  async submit(submission: FeedbackSubmission): Promise<void> {
    await setScanFeedback(submission.scanId, submission.feedback);
  }

  // Local-only: contribution needs the cloud, so this is a no-op here.
  async capture(): Promise<void> {}
}
