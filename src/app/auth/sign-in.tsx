import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/core/theme/useTheme';
import { FloraMascot } from '@/core/ui/FloraMascot';
import { PressableScale } from '@/core/ui/PressableScale';
import { useAuth } from '@/features/auth/AuthProvider';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

  const isSignIn = mode === 'signIn';
  const isSignUp = mode === 'signUp';

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setNotice(null);
    if (next !== 'resetVerify') setCode('');
  }

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      if (e instanceof Error && e.message === 'confirm-email') {
        setNotice(tx('auth.confirmEmailSent'));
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
    if (password.length < 6) {
      setError(tx('auth.weakPassword'));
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
    if (password.length < 6) {
      setError(tx('auth.weakPassword'));
      return;
    }
    await run(async () => {
      await updatePassword(password);
      router.back();
    });
  }

  const field = {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 50,
    color: c.text,
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
  } as const;

  const heading = TITLES[mode];
  const primaryLabel =
    mode === 'resetRequest' ? 'auth.sendCode'
    : mode === 'resetVerify' ? 'auth.verifyCode'
    : mode === 'resetNew' ? 'auth.savePassword'
    : isSignIn ? 'auth.signIn' : 'auth.signUp';
  const onPrimary =
    mode === 'resetRequest' ? submitResetRequest
    : mode === 'resetVerify' ? submitResetVerify
    : mode === 'resetNew' ? submitNewPassword
    : submit;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 24, paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tx('auth.continueGuest')} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
          <X size={22} color={c.text} />
        </Pressable>

        <View style={{ alignItems: 'center', marginTop: 12, marginBottom: 24 }}>
          <FloraMascot size={84} expression="happy" />
        </View>

        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 26 }}>{tx(heading.title)}</Text>
        <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22, marginTop: 6 }}>{tx(heading.subtitle)}</Text>

        <View style={{ gap: 12, marginTop: 24 }}>
          {(isSignIn || isSignUp || mode === 'resetRequest') && (
            <TextInput
              style={field}
              placeholder={tx('auth.email')}
              placeholderTextColor={c.textFaint}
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
            <TextInput
              style={field}
              placeholder={tx('auth.code')}
              placeholderTextColor={c.textFaint}
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              maxLength={6}
              editable={!busy}
            />
          )}
          {(isSignIn || isSignUp || mode === 'resetNew') && (
            <TextInput
              style={field}
              placeholder={tx(mode === 'resetNew' ? 'auth.newPassword' : 'auth.password')}
              placeholderTextColor={c.textFaint}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              editable={!busy}
            />
          )}
        </View>

        {error && <Text style={{ color: c.dangerFg, fontFamily: 'Inter_500Medium', fontSize: 13, marginTop: 12 }}>{error}</Text>}
        {notice && <Text style={{ color: c.primaryText, fontFamily: 'Inter_500Medium', fontSize: 13, marginTop: 12 }}>{notice}</Text>}

        <PressableScale
          onPress={onPrimary}
          haptic="medium"
          disabled={busy}
          accessibilityLabel={tx(primaryLabel)}
          style={{ marginTop: 20, backgroundColor: c.primary, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.7 : 1 }}
        >
          {busy ? <ActivityIndicator color={c.onPrimary} /> : <Text style={{ color: c.onPrimary, fontFamily: 'Inter_600SemiBold', fontSize: 16 }}>{tx(primaryLabel)}</Text>}
        </PressableScale>

        {isSignIn && (
          <Pressable onPress={() => switchMode('resetRequest')} disabled={busy} style={{ marginTop: 16, alignItems: 'center' }}>
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_500Medium', fontSize: 14 }}>{tx('auth.forgot')}</Text>
          </Pressable>
        )}

        {mode === 'resetVerify' && (
          <Pressable onPress={submitResetRequest} disabled={busy} style={{ marginTop: 16, alignItems: 'center' }}>
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_500Medium', fontSize: 14 }}>{tx('auth.resendCode')}</Text>
          </Pressable>
        )}

        {(isSignIn || isSignUp) && (
          <Pressable onPress={() => switchMode(isSignIn ? 'signUp' : 'signIn')} disabled={busy} style={{ marginTop: 18, alignItems: 'center' }}>
            <Text style={{ color: c.primaryText, fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>{tx(isSignIn ? 'auth.toggleToSignUp' : 'auth.toggleToSignIn')}</Text>
          </Pressable>
        )}

        {(mode === 'resetRequest' || mode === 'resetVerify') && (
          <Pressable onPress={() => switchMode('signIn')} disabled={busy} style={{ marginTop: 18, alignItems: 'center' }}>
            <Text style={{ color: c.primaryText, fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>{tx('auth.backToSignIn')}</Text>
          </Pressable>
        )}

        {(isSignIn || isSignUp) && (
          <Pressable onPress={() => router.back()} disabled={busy} style={{ marginTop: 16, alignItems: 'center' }}>
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_500Medium', fontSize: 14 }}>{tx('auth.continueGuest')}</Text>
          </Pressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
