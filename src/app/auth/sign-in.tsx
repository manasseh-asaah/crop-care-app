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

export default function SignIn() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const { signIn, signUp } = useAuth();

  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSignIn = mode === 'signIn';

  async function submit() {
    if (busy) return;
    const mail = email.trim();
    if (!EMAIL_RE.test(mail)) {
      setError(tx('auth.invalidEmail'));
      return;
    }
    if (password.length < 6) {
      setError(tx('auth.weakPassword'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (isSignIn) await signIn(mail, password);
      else await signUp(mail, password);
      router.back();
    } catch {
      setError(tx('auth.error'));
      setBusy(false);
    }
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

        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 26 }}>{tx(isSignIn ? 'auth.signInTitle' : 'auth.signUpTitle')}</Text>
        <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22, marginTop: 6 }}>{tx(isSignIn ? 'auth.signInSubtitle' : 'auth.signUpSubtitle')}</Text>

        <View style={{ gap: 12, marginTop: 24 }}>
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
          <TextInput
            style={field}
            placeholder={tx('auth.password')}
            placeholderTextColor={c.textFaint}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            editable={!busy}
          />
        </View>

        {error && <Text style={{ color: c.danger, fontFamily: 'Inter_500Medium', fontSize: 13.5, marginTop: 12 }}>{error}</Text>}

        <PressableScale
          onPress={submit}
          haptic="medium"
          disabled={busy}
          accessibilityLabel={tx(isSignIn ? 'auth.signIn' : 'auth.signUp')}
          style={{ marginTop: 20, backgroundColor: c.primary, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.7 : 1 }}
        >
          {busy ? <ActivityIndicator color={c.onPrimary} /> : <Text style={{ color: c.onPrimary, fontFamily: 'Inter_600SemiBold', fontSize: 16 }}>{tx(isSignIn ? 'auth.signIn' : 'auth.signUp')}</Text>}
        </PressableScale>

        <Pressable onPress={() => { setMode(isSignIn ? 'signUp' : 'signIn'); setError(null); }} disabled={busy} style={{ marginTop: 18, alignItems: 'center' }}>
          <Text style={{ color: c.primary, fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>{tx(isSignIn ? 'auth.toggleToSignUp' : 'auth.toggleToSignIn')}</Text>
        </Pressable>

        <Pressable onPress={() => router.back()} disabled={busy} style={{ marginTop: 16, alignItems: 'center' }}>
          <Text style={{ color: c.textMuted, fontFamily: 'Inter_500Medium', fontSize: 14 }}>{tx('auth.continueGuest')}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
