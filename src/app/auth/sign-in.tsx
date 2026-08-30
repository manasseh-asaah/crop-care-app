import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/core/theme/useTheme';
import { isAuthError, type AuthErrorCode } from '@/services/auth/AuthError';
import { passwordMessageKeys } from '@/services/auth/passwordMessage';
import { Button, FloraMascot, PressableScale, StackHeader, Text, TextField } from '@/core/ui';
import { useAuth } from '@/features/auth/AuthProvider';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// What each failure actually means, so the farmer is told what to do about it
// rather than that "something went wrong".
const ERROR_KEY: Record<AuthErrorCode, string> = {
  'email-taken': 'auth.emailTaken',
  'invalid-credentials': 'auth.invalidCredentials',
  'weak-password': 'auth.weakPassword',
  'invalid-email': 'auth.invalidEmail',
  'signups-disabled': 'auth.signupsDisabled',
  'too-many': 'auth.tooMany',
  offline: 'auth.offline',
  'not-configured': 'auth.notConfigured',
  'confirm-email': 'auth.confirmEmailSent',
  unknown: 'auth.error',
};

type Mode = 'signIn' | 'signUp' | 'resetRequest' | 'resetVerify' | 'resetNew';

const TITLES: Record<Mode, { title: string; subtitle: string }> = {
  signIn: { title: 'auth.signInTitle', subtitle: 'auth.signInSubtitle' },
  signUp: { title: 'auth.signUpTitle', subtitle: 'auth.signUpSubtitle' },
  resetRequest: { title: 'auth.resetTitle', subtitle: 'auth.resetSubtitle' },
  resetVerify: { title: 'auth.resetTitle', subtitle: 'auth.codeSent' },
  resetNew: { title: 'auth.newPasswordTitle', subtitle: 'auth.newPasswordSubtitle' },
};

export default function SignIn() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const { signIn, signUp, sendOtp, verifyOtp, updatePassword } = useAuth();

  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [takenEmail, setTakenEmail] = useState(false);

  const isSignIn = mode === 'signIn';
  const isSignUp = mode === 'signUp';

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setNotice(null);
    setTakenEmail(false);
    if (next !== 'resetVerify') setCode('');
  }

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    setTakenEmail(false);
    try {
      await action();
    } catch (e) {
      if (isAuthError(e) && e.code === 'confirm-email') {
        setNotice(tx('auth.confirmEmailSent'));
      } else if (isAuthError(e)) {
        setError(
          e.code === 'weak-password'
            ? passwordMessageKeys(e)
                .map((p) => tx(p.key, p.params))
                .join(' ')
            : tx(ERROR_KEY[e.code]),
        );
        setTakenEmail(e.code === 'email-taken' && mode === 'signUp');
      } else {
        setError(tx(mode === 'resetVerify' ? 'auth.invalidCode' : 'auth.error'));
      }
    } finally {
      setBusy(false);
    }
  }

  function requireEmail(): string | null {
    const mail = email.trim();
    if (!EMAIL_RE.test(mail)) {
      setError(tx('auth.invalidEmail'));
      return null;
    }
    return mail;
  }

  async function submit() {
    const mail = requireEmail();
    if (!mail) return;
    if (password.length === 0) {
      setError(tx('auth.passwordEmpty'));
      return;
    }
    await run(async () => {
      if (isSignIn) await signIn(mail, password);
      else await signUp(mail, password);
      router.back();
    });
  }

  async function submitResetRequest() {
    const mail = requireEmail();
    if (!mail) return;
    await run(async () => {
      await sendOtp(mail);
      switchMode('resetVerify');
    });
  }

  async function submitResetVerify() {
    const mail = email.trim();
    if (code.trim().length < 6) {
      setError(tx('auth.invalidCode'));
      return;
    }
    await run(async () => {
      await verifyOtp(mail, code.trim());
      switchMode('resetNew');
    });
  }

  async function submitNewPassword() {
    if (password.length === 0) {
      setError(tx('auth.passwordEmpty'));
      return;
    }
    await run(async () => {
      await updatePassword(password);
      router.back();
    });
  }

  const heading = TITLES[mode];
  const primaryLabel =
    mode === 'resetRequest' ? 'auth.sendCode'
    : mode === 'resetVerify' ? 'auth.verifyCode'
    : mode === 'resetNew' ? 'auth.savePassword'
    : isSignIn ? 'auth.signIn'
    : 'auth.signUp';
  const onPrimary =
    mode === 'resetRequest' ? submitResetRequest
    : mode === 'resetVerify' ? submitResetVerify
    : mode === 'resetNew' ? submitNewPassword
    : submit;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <StackHeader
        title={tx(heading.title)}
        onBack={() => router.back()}
        backLabel={tx('auth.continueGuest')}
      />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: t.spacing.gutter,
          paddingBottom: insets.bottom + t.spacing.xl,
          gap: t.spacing.lg,
        }}
      >
        <View style={{ alignItems: 'center', paddingVertical: t.spacing.md }}>
          <FloraMascot size={80} expression="happy" />
        </View>

        <Text variant="body" tone="muted">
          {tx(heading.subtitle)}
        </Text>

        <View style={{ gap: t.spacing.md }}>
          {(isSignIn || isSignUp || mode === 'resetRequest') && (
            <TextField
              placeholder={tx('auth.email')}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              editable={!busy}
            />
          )}
          {mode === 'resetVerify' && (
            <TextField
              placeholder={tx('auth.code')}
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              maxLength={6}
              editable={!busy}
            />
          )}
          {(isSignIn || isSignUp || mode === 'resetNew') && (
            <TextField
              placeholder={tx(mode === 'resetNew' ? 'auth.newPassword' : 'auth.password')}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              editable={!busy}
            />
          )}
        </View>

        {error && (
          <Text variant="label" color={c.dangerFg} accessibilityLiveRegion="polite" accessibilityRole="alert">
            {error}
          </Text>
        )}
        {takenEmail && (
          <Button title={tx('auth.signIn')} variant="secondary" onPress={() => switchMode('signIn')} />
        )}
        {notice && (
          <Text variant="label" tone="primary" accessibilityLiveRegion="polite">
            {notice}
          </Text>
        )}

        <Button title={tx(primaryLabel)} size="lg" onPress={onPrimary} loading={busy} />

        <View style={{ gap: t.spacing.md, alignItems: 'center' }}>
          {isSignIn && (
            <LinkButton label={tx('auth.forgot')} onPress={() => switchMode('resetRequest')} />
          )}
          {mode === 'resetVerify' && <LinkButton label={tx('auth.resendCode')} onPress={submitResetRequest} />}
          {(isSignIn || isSignUp) && (
            <LinkButton
              label={tx(isSignIn ? 'auth.toggleToSignUp' : 'auth.toggleToSignIn')}
              onPress={() => switchMode(isSignIn ? 'signUp' : 'signIn')}
              primary
            />
          )}
          {(mode === 'resetRequest' || mode === 'resetVerify') && (
            <LinkButton label={tx('auth.backToSignIn')} onPress={() => switchMode('signIn')} primary />
          )}
          {(isSignIn || isSignUp) && (
            <LinkButton label={tx('auth.continueGuest')} onPress={() => router.back()} />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // Secondary routes through the flow: text links, so the one filled button on
  // the screen is unambiguously the thing to press.
  function LinkButton({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
    return (
      <PressableScale
        onPress={onPress}
        disabled={busy}
        haptic="light"
        accessibilityLabel={label}
        hitSlop={8}
        style={{ minHeight: t.hit.min, justifyContent: 'center', paddingHorizontal: t.spacing.md }}
      >
        <Text variant="label" tone={primary ? 'primary' : 'muted'} center>
          {label}
        </Text>
      </PressableScale>
    );
  }
}
