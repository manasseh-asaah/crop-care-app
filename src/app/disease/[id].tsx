import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { StatusBar } from 'expo-status-bar';
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, ChevronDown, ChevronUp, ClipboardCheck, HelpCircle, Share2, Sparkles, Trash2, Volume2, VolumeX, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Animated, Easing, Image, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReducedMotion } from '@/core/hooks/useReducedMotion';
import { useAppStore } from '@/core/store/appStore';
import { useTheme } from '@/core/theme/useTheme';
import type { Scan, ScanFeedback, TreatmentPlan } from '@/core/types';
import { CropIcon } from '@/core/ui/CropIcon';
import { FloraMascot } from '@/core/ui/FloraMascot';
import { PressableScale } from '@/core/ui/PressableScale';
import { contentFor } from '@/features/diagnosis/content';
import { useWeather } from '@/features/enrichment/useWeather';
import { deleteScan, getScanById } from '@/lib/db';
import { deleteScanPhoto } from '@/lib/photos';
import { getServices } from '@/services/registry';

const HERO: Record<string, [string, string]> = {
  High: ['#7F1D1D', '#DC2626'],
  Moderate: ['#78350F', '#D97706'],
  Good: ['#052E16', '#16A34A'],
};

const FEEDBACK_OPTIONS: { value: ScanFeedback; Icon: typeof Check }[] = [
  { value: 'correct', Icon: Check },
  { value: 'incorrect', Icon: X },
  { value: 'unsure', Icon: HelpCircle },
];

export default function DiseaseDetail() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx, i18n } = useTranslation();
  const reduced = useReducedMotion();
  const weather = useWeather();
  const { id } = useLocalSearchParams<{ id: string }>();

  const contributeData = useAppStore((s) => s.contributeData);
  const setContributeData = useAppStore((s) => s.setContributeData);
  const [scan, setScan] = useState<Scan | null | undefined>(undefined);
  const [feedback, setFeedback] = useState<ScanFeedback | undefined>(undefined);
  const [treatment, setTreatment] = useState<TreatmentPlan | null>(null);
  const [sciOpen, setSciOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const detection = scan?.result.detections[0];
  const crop = detection?.crop ?? 'Crop';
  const diseaseKey = detection?.disease;
  const confidenceRaw = detection?.confidence;
  const content = contentFor(crop, diseaseKey ?? '');
  const info = {
    ...content,
    confidence: Math.round((detection?.confidence ?? 0) * 100),
  };
  const heroGradient = HERO[info.severity];
  const healthy = info.severity === 'Good';

  const uiOpacity = useRef(new Animated.Value(0)).current;
  const [showUI, setShowUI] = useState(false);
  const conf = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let active = true;
    if (!id) {
      setScan(null);
      return;
    }
    getScanById(id).then((s) => {
      if (!active) return;
      setScan(s);
      setFeedback(s?.feedback);
    });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (scan === undefined) return; // still loading

    Haptics.notificationAsync(healthy ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning);

    if (reduced) {
      setShowUI(true);
      uiOpacity.setValue(1);
      conf.setValue(info.confidence);
      return;
    }

    const tm = setTimeout(() => {
      setShowUI(true);
      Animated.timing(uiOpacity, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    }, 400);

    Animated.timing(conf, { toValue: info.confidence, duration: 900, delay: 250, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    Animated.sequence([
      Animated.delay(250),
      Animated.spring(pulse, { toValue: 1.08, friction: 4, useNativeDriver: true }),
      Animated.spring(pulse, { toValue: 1, friction: 5, useNativeDriver: true }),
    ]).start();

    return () => clearTimeout(tm);
  }, [scan, conf, healthy, info.confidence, pulse, uiOpacity, reduced]);

  useEffect(() => {
    if (!diseaseKey || confidenceRaw == null) return;
    let active = true;
    getServices()
      .solution.getTreatment({
        crop,
        disease: diseaseKey,
        confidence: confidenceRaw,
        locale: i18n.language,
        context: weather.data,
      })
      .then((p) => {
        if (active) setTreatment(p);
      });
    return () => {
      active = false;
    };
  }, [crop, diseaseKey, confidenceRaw, weather.data, i18n.language]);

  useEffect(() => {
    if (!scan) return;
    getServices().analytics.track('diagnosis_viewed', { crop, disease: diseaseKey ?? '', status: scan.result.status });
  }, [scan, crop, diseaseKey]);

  const barWidth = conf.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });

  // Stop reading aloud when the screen goes away.
  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  function onListen() {
    Haptics.selectionAsync();
    if (speaking) {
      Speech.stop();
      setSpeaking(false);
      return;
    }
    const parts = [`${crop}. ${info.name}.`, info.description];
    if (treatment) {
      parts.push(treatment.summary, ...treatment.steps.map((s, i) => `Step ${i + 1}. ${s}`));
    }
    setSpeaking(true);
    Speech.speak(parts.join(' '), {
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  }

  async function onShare() {
    const lines = [tx('share.header'), `${crop}: ${info.name} (${info.confidence}% ${tx('disease.confidence').toLowerCase()})`];
    if (treatment) {
      lines.push('', treatment.summary, '', ...treatment.steps.map((s, i) => `${i + 1}. ${s}`));
    }
    lines.push('', tx('share.footer'));
    getServices().analytics.track('diagnosis_shared', { crop, disease: diseaseKey ?? '' });
    try {
      await Share.share({ message: lines.join('\n') });
    } catch {
      // user dismissed the sheet or no share target; nothing to do
    }
  }

  function onDelete() {
    Alert.alert(tx('disease.deleteTitle'), tx('disease.deleteBody'), [
      { text: tx('common.cancel'), style: 'cancel' },
      {
        text: tx('disease.deleteConfirm'),
        style: 'destructive',
        onPress: async () => {
          if (!scan) return;
          await deleteScan(scan.id);
          deleteScanPhoto(scan.imageUri).catch(() => {});
          getServices().sync.removeScan(scan.id).catch(() => {});
          router.back();
        },
      },
    ]);
  }

  async function onFeedback(value: ScanFeedback) {
    if (!scan) return;
    setFeedback(value);
    Haptics.selectionAsync();
    getServices().analytics.track('feedback_submitted', { value });
    try {
      await getServices().feedback.submit({ scanId: scan.id, result: scan.result, feedback: value, imageUri: scan.imageUri });
    } catch {
      // keep the local selection; persistence retries on the next tap
    }
  }

  if (scan === undefined) {
    return (
      <View style={{ flex: 1, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
        <StatusBar style={t.dark ? 'light' : 'dark'} />
        <ActivityIndicator color={c.primary} />
      </View>
    );
  }

  // Not found, rejected ("Other"), or too-uncertain-to-name → no detection to show.
  if (!scan || scan.result.detections.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <StatusBar style={t.dark ? 'light' : 'dark'} />
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tx('a11y.goBack')} style={{ position: 'absolute', top: insets.top + 8, left: 16, width: 42, height: 42, borderRadius: 21, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
          <ArrowLeft size={22} color={c.text} />
        </Pressable>
        <FloraMascot size={110} expression="sleepy" />
        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 22, marginTop: 20, textAlign: 'center' }}>{tx('disease.rejectedTitle')}</Text>
        <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8, maxWidth: 300 }}>{tx('disease.rejectedBody')}</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <StatusBar style="light" />
      <LinearGradient colors={heroGradient} style={{ height: 320, alignItems: 'center', justifyContent: 'center' }}>
        {scan.imageUri && !imgError ? (
          <>
            {/* the farmer's own photo is the hero; scrim keeps the header icons legible */}
            <Image
              source={{ uri: scan.imageUri }}
              onError={() => setImgError(true)}
              resizeMode="cover"
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            />
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.28)' }} />
            <View style={{ position: 'absolute', bottom: 34, left: 20, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 18, padding: 7 }}>
              <CropIcon crop={crop} size={26} tile={false} />
            </View>
          </>
        ) : (
          <CropIcon crop={crop} size={116} tile={false} />
        )}
        {/* Flora reacting, overlapping the sheet edge */}
        <View style={{ position: 'absolute', bottom: 0, right: 24 }}>
          <FloraMascot size={92} expression={healthy ? 'happy' : 'thinking'} />
        </View>
      </LinearGradient>

      {showUI && (
        <Animated.View style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', opacity: uiOpacity }}>
          <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tx('a11y.goBack')} style={iconBtn}>
            <ArrowLeft size={22} color="#FFFFFF" />
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable onPress={onListen} accessibilityRole="button" accessibilityLabel={tx('a11y.readAloud')} style={[iconBtn, speaking && { backgroundColor: 'rgba(255,255,255,0.35)' }]}>
              {speaking ? <VolumeX size={20} color="#FFFFFF" /> : <Volume2 size={20} color="#FFFFFF" />}
            </Pressable>
            <Pressable onPress={onDelete} accessibilityRole="button" accessibilityLabel={tx('a11y.deleteScan')} style={iconBtn}>
              <Trash2 size={20} color="#FFFFFF" />
            </Pressable>
            <Pressable onPress={onShare} accessibilityRole="button" accessibilityLabel={tx('a11y.shareDiagnosis')} style={iconBtn}>
              <Share2 size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </Animated.View>
      )}

      <ScrollView style={{ flex: 1, marginTop: -24 }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 22, paddingHorizontal: 20 }}>
          <Text style={{ color: c.textMuted, fontFamily: 'Inter_500Medium', fontSize: 14 }}>{crop}</Text>
          <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 26, marginTop: 2 }}>{tx(info.nameKey, { defaultValue: info.name })}</Text>
          {info.scientific !== '—' && (
            <Text style={{ color: c.textFaint, fontFamily: 'Inter_400Regular', fontSize: 14, fontStyle: 'italic', marginTop: 2 }}>{info.scientific}</Text>
          )}

          {scan.result.status === 'uncertain' && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.warningBg, borderColor: c.warning, borderWidth: 1, borderRadius: 12, padding: 10, marginTop: 14 }}>
              <AlertTriangle size={16} color={c.warning} />
              <Text style={{ flex: 1, color: c.warningFg, fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 17 }}>{tx('disease.uncertain')}</Text>
            </View>
          )}

          {/* animated confidence */}
          <View style={{ marginTop: 18 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: c.textMuted, fontFamily: 'Inter_500Medium', fontSize: 13 }}>{tx('disease.confidence')}</Text>
              <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{info.confidence}%</Text>
            </View>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: c.surfaceAlt, overflow: 'hidden' }}>
              <Animated.View style={{ height: 8, borderRadius: 4, width: barWidth, backgroundColor: heroGradient[1] }} />
            </View>
            <Text style={{ color: c.textFaint, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 16, marginTop: 6 }}>{tx('disease.confidenceHint')}</Text>
          </View>

          <View style={{ flexDirection: 'row', marginTop: 18, backgroundColor: c.surfaceAlt, borderRadius: 16, paddingVertical: 14 }}>
            <StatCol label={tx('disease.affected')} value={tx('disease.leaf')} c={c} />
            <View style={{ width: 1, backgroundColor: c.border }} />
            <Animated.View style={{ flex: 1, alignItems: 'center', transform: [{ scale: pulse }] }}>
              <Text style={{ color: heroGradient[1], fontFamily: 'Inter_700Bold', fontSize: 18 }}>{healthy ? tx('disease.healthy') : tx('disease.active')}</Text>
              <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 }}>{tx('disease.status')}</Text>
            </Animated.View>
            <View style={{ width: 1, backgroundColor: c.border }} />
            <StatCol label={tx('disease.crop')} value={crop} c={c} />
          </View>

          <Section title={tx('disease.overview')} c={c}>
            <Text style={{ color: c.text, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 23 }}>{info.description}</Text>
          </Section>

          {info.symptoms.length > 0 && (
            <Section title={tx('disease.symptoms')} c={c}>
              <View style={{ gap: 8 }}>
                {info.symptoms.map((s) => (
                  <View key={s} style={{ flexDirection: 'row', gap: 10 }}>
                    <Text style={{ color: heroGradient[1], fontFamily: 'Inter_700Bold' }}>–</Text>
                    <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22 }}>{s}</Text>
                  </View>
                ))}
              </View>
            </Section>
          )}

          {treatment && (
            <Section title={tx('disease.actionsToTake')} c={c}>
              <Text style={{ color: c.text, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 23, marginBottom: 12 }}>{treatment.summary}</Text>
              <View style={{ backgroundColor: c.successBg, borderColor: c.successBg, borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2 size={20} color={c.success} />
                  <Text style={{ color: c.successFg, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx('disease.recommendedPlan')}</Text>
                </View>
                {treatment.steps.map((r, i) => (
                  <View key={r} style={{ flexDirection: 'row', gap: 10 }}>
                    <Text style={{ color: c.successFg, fontFamily: 'Inter_700Bold', fontSize: 14 }}>{i + 1}.</Text>
                    <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22 }}>{r}</Text>
                  </View>
                ))}
              </View>
              {/* Offered right after the advice, which is when the farmer
                  actually goes and sprays. */}
              <PressableScale
                onPress={() => router.push({ pathname: '/treatments/log', params: { crop: crop.toLowerCase(), scanId: id } })}
                haptic="medium"
                accessibilityLabel={tx('treatments.logTitle')}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 14, paddingVertical: 13, marginTop: 14 }}
              >
                <ClipboardCheck size={18} color={c.primary} />
                <Text style={{ color: c.primaryText, fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>{tx('treatments.logThis')}</Text>
              </PressableScale>
            </Section>
          )}

          {treatment && treatment.prevention.length > 0 && (
            <Section title={tx('disease.prevention')} c={c}>
              <View style={{ gap: 8 }}>
                {treatment.prevention.map((p) => (
                  <View key={p} style={{ flexDirection: 'row', gap: 10 }}>
                    <Text style={{ color: c.successFg, fontFamily: 'Inter_700Bold' }}>–</Text>
                    <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22 }}>{p}</Text>
                  </View>
                ))}
              </View>
            </Section>
          )}

          {info.agronomy && (
            <CollapsibleSection
              title={tx('disease.science')}
              open={sciOpen}
              onToggle={() => {
                Haptics.selectionAsync();
                setSciOpen((v) => !v);
              }}
              c={c}
            >
              <Text style={{ color: c.text, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 23 }}>{info.agronomy}</Text>
            </CollapsibleSection>
          )}

          {treatment && (
            <Text style={{ color: c.textFaint, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 17, marginTop: 18 }}>{tx('disease.disclaimer')}</Text>
          )}

          {scan && (
            <Section title={tx('feedback.question')} c={c}>
              {!contributeData && (
                <PressableScale
                  onPress={() => {
                    Haptics.selectionAsync();
                    setContributeData(true);
                    getServices().feedback.capture(scan).catch(() => {});
                  }}
                  scaleTo={0.98}
                  accessibilityLabel={tx('consent.inlineAsk')}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surfaceAlt, borderRadius: 12, padding: 12, marginBottom: 12 }}
                >
                  <Sparkles size={18} color={c.primary} />
                  <Text style={{ flex: 1, color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18 }}>{tx('consent.inlineAsk')}</Text>
                  <Text style={{ color: c.primaryText, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{tx('consent.turnOn')}</Text>
                </PressableScale>
              )}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {FEEDBACK_OPTIONS.map(({ value, Icon }) => {
                  const active = feedback === value;
                  return (
                    <PressableScale
                      key={value}
                      onPress={() => onFeedback(value)}
                      scaleTo={0.97}
                      accessibilityLabel={tx(`feedback.${value}`)}
                      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: active ? c.primary : c.border, backgroundColor: active ? c.primary : c.surface }}
                    >
                      <Icon size={16} color={active ? c.onPrimary : c.textMuted} />
                      <Text style={{ color: active ? c.onPrimary : c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{tx(`feedback.${value}`)}</Text>
                    </PressableScale>
                  );
                })}
              </View>
              {feedback && (
                <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13, marginTop: 10 }}>{tx('feedback.thanks')}</Text>
              )}
            </Section>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function Section({ title, children, c }: { title: string; children: React.ReactNode; c: { text: string } }) {
  return (
    <View style={{ marginTop: 22 }}>
      <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 17, marginBottom: 10 }}>{title}</Text>
      {children}
    </View>
  );
}

function CollapsibleSection({ title, open, onToggle, children, c }: { title: string; open: boolean; onToggle: () => void; children: React.ReactNode; c: { text: string; textMuted: string } }) {
  return (
    <View style={{ marginTop: 22 }}>
      <Pressable onPress={onToggle} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 17 }}>{title}</Text>
        {open ? <ChevronUp size={20} color={c.textMuted} /> : <ChevronDown size={20} color={c.textMuted} />}
      </Pressable>
      {open && <View style={{ marginTop: 10 }}>{children}</View>}
    </View>
  );
}

function StatCol({ label, value, c }: { label: string; value: string; c: { text: string; textMuted: string } }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 18 }}>{value}</Text>
      <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 }}>{label}</Text>
    </View>
  );
}

const iconBtn = { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.25)', alignItems: 'center', justifyContent: 'center' } as const;
