import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { StatusBar } from 'expo-status-bar';
import {
  AlertTriangle,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  HelpCircle,
  Share2,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Animated, Easing, Image, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReducedMotion } from '@/core/hooks/useReducedMotion';
import { useAppStore } from '@/core/store/appStore';
import { severityColors } from '@/core/theme/tokens';
import { useTheme } from '@/core/theme/useTheme';
import type { Scan, ScanFeedback, TreatmentPlan } from '@/core/types';
import {
  Button,
  Card,
  CropIcon,
  EmptyState,
  ListGroup,
  ListRow,
  Pill,
  PressableScale,
  StackHeader,
  Text,
} from '@/core/ui';
import { contentFor, SEVERITY_BADGE } from '@/features/diagnosis/content';
import { deleteScanEverywhere } from '@/features/diagnosis/deleteScanEverywhere';
import { useWeather } from '@/features/enrichment/useWeather';
import { getScanById } from '@/lib/db';
import { getServices } from '@/services/registry';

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
  const info = { ...content, confidence: Math.round((detection?.confidence ?? 0) * 100) };
  const severity = SEVERITY_BADGE[info.severity];
  const sc = severityColors(severity, c);
  const healthy = severity === 'good';

  const conf = useRef(new Animated.Value(0)).current;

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
    Haptics.notificationAsync(
      healthy ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
    );
    if (reduced) {
      conf.setValue(info.confidence);
      return;
    }
    // The bar fills once, as feedback that the number is a measurement rather
    // than a label. Nothing else on this screen moves.
    Animated.timing(conf, {
      toValue: info.confidence,
      duration: 700,
      delay: 150,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [scan, conf, healthy, info.confidence, reduced]);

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
    getServices().analytics.track('diagnosis_viewed', {
      crop,
      disease: diseaseKey ?? '',
      status: scan.result.status,
    });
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
    const lines = [
      tx('share.header'),
      `${crop}: ${info.name} (${info.confidence}% ${tx('disease.confidence').toLowerCase()})`,
    ];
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
          await deleteScanEverywhere(scan.id, scan.imageUri);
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
      await getServices().feedback.submit({
        scanId: scan.id,
        result: scan.result,
        feedback: value,
        imageUri: scan.imageUri,
      });
    } catch {
      // keep the local selection; persistence retries on the next tap
    }
  }

  if (scan === undefined) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
        <StatusBar style={t.dark ? 'light' : 'dark'} />
        <ActivityIndicator color={c.primary} />
      </View>
    );
  }

  // Not found, rejected ("Other"), or too uncertain to name. This state gets the
  // same care as a hit: being told plainly that the app does not know is what
  // makes the times it does know worth believing.
  if (!scan || scan.result.detections.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <StatusBar style={t.dark ? 'light' : 'dark'} />
        <StackHeader title={tx('disease.rejectedTitle')} onBack={() => router.back()} backLabel={tx('a11y.goBack')} />
        <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: t.spacing.gutter }}>
          <EmptyState
            body={tx('disease.rejectedBody')}
            expression="thinking"
            actionLabel={tx('disease.retake')}
            onAction={() => router.replace('/scan')}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <StackHeader
        title={tx(info.nameKey, { defaultValue: info.name })}
        onBack={() => router.back()}
        backLabel={tx('a11y.goBack')}
        trailing={
          <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
            <IconAction label={tx('a11y.readAloud')} onPress={onListen} active={speaking}>
              {speaking ? <VolumeX size={20} color={c.primary} /> : <Volume2 size={20} color={c.textMuted} />}
            </IconAction>
            <IconAction label={tx('a11y.shareDiagnosis')} onPress={onShare}>
              <Share2 size={20} color={c.textMuted} />
            </IconAction>
            <IconAction label={tx('a11y.deleteScan')} onPress={onDelete}>
              <Trash2 size={20} color={c.textMuted} />
            </IconAction>
          </View>
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: t.spacing.gutter,
          paddingBottom: insets.bottom + t.spacing.xxl,
          gap: t.spacing.lg,
        }}
      >
        {/* The farmer's own photo, then the verdict. Nothing between them. */}
        <View
          style={{
            height: 220,
            borderRadius: t.radius.card,
            overflow: 'hidden',
            backgroundColor: c.surfaceAlt,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {scan.imageUri && !imgError ? (
            <Image
              source={{ uri: scan.imageUri }}
              onError={() => setImgError(true)}
              resizeMode="cover"
              style={{ width: '100%', height: '100%' }}
            />
          ) : (
            <CropIcon crop={crop} size={96} tile={false} />
          )}
        </View>

        <View style={{ gap: t.spacing.sm }}>
          <Text variant="display">{tx(info.nameKey, { defaultValue: info.name })}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, flexWrap: 'wrap' }}>
            <Pill label={tx(`crops.${crop.toLowerCase()}`, { defaultValue: crop })} />
            <Pill label={tx(`severity.${severity}`)} tone={severity} />
            <Text variant="caption" tone="muted" tabular>
              {info.confidence}% {tx('disease.confidence').toLowerCase()}
            </Text>
          </View>
          {info.scientific !== '—' && (
            <Text variant="caption" tone="faint" italic>
              {info.scientific}
            </Text>
          )}
        </View>

        {scan.result.status === 'uncertain' && (
          <Card tone="warning" style={{ gap: t.spacing.md }}>
            <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
              <AlertTriangle size={18} color={c.warningFg} />
              <Text variant="caption" color={c.warningFg} style={{ flex: 1 }}>
                {tx('disease.uncertain')}
              </Text>
            </View>
            <Button
              title={tx('disease.retake')}
              icon={Camera}
              variant="secondary"
              onPress={() => router.replace('/scan')}
            />
          </Card>
        )}

        <View style={{ gap: t.spacing.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text variant="caption" tone="muted">
              {tx('disease.confidence')}
            </Text>
            <Text variant="caption" tabular>
              {info.confidence}%
            </Text>
          </View>
          <View style={{ height: 8, borderRadius: t.radius.pill, backgroundColor: c.surfaceAlt, overflow: 'hidden' }}>
            <Animated.View style={{ height: 8, borderRadius: t.radius.pill, width: barWidth, backgroundColor: sc.accent }} />
          </View>
          <Text variant="caption" tone="faint">
            {tx('disease.confidenceHint')}
          </Text>
        </View>

        <Section title={tx('disease.overview')}>
          <Text variant="body">{info.description}</Text>
        </Section>

        {info.symptoms.length > 0 && (
          <Section title={tx('disease.symptoms')}>
            <ListGroup>
              {info.symptoms.map((s) => (
                <ListRow key={s} label={s} chevron={false} />
              ))}
            </ListGroup>
          </Section>
        )}

        {treatment && (
          <Section title={tx('disease.actionsToTake')}>
            <Text variant="body">{treatment.summary}</Text>
            <ListGroup>
              {treatment.steps.map((r, i) => (
                <ListRow key={r} label={`${i + 1}. ${r}`} chevron={false} />
              ))}
            </ListGroup>
            {/* Offered right after the advice, which is when the farmer
                actually goes and sprays. */}
            <Button
              title={tx('treatments.logThis')}
              icon={ClipboardCheck}
              variant="secondary"
              onPress={() =>
                router.push({ pathname: '/treatments/log', params: { crop: crop.toLowerCase(), scanId: id } })
              }
            />
          </Section>
        )}

        {treatment && treatment.prevention.length > 0 && (
          <Section title={tx('disease.prevention')}>
            <ListGroup>
              {treatment.prevention.map((p) => (
                <ListRow key={p} label={p} chevron={false} />
              ))}
            </ListGroup>
          </Section>
        )}

        {info.agronomy && (
          <View style={{ gap: t.spacing.md }}>
            <PressableScale
              onPress={() => {
                Haptics.selectionAsync();
                setSciOpen((v) => !v);
              }}
              accessibilityLabel={tx('disease.science')}
              accessibilityState={{ expanded: sciOpen }}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <Text variant="heading">{tx('disease.science')}</Text>
              {sciOpen ? <ChevronUp size={20} color={c.textMuted} /> : <ChevronDown size={20} color={c.textMuted} />}
            </PressableScale>
            {sciOpen && <Text variant="body">{info.agronomy}</Text>}
          </View>
        )}

        {treatment && (
          <Text variant="caption" tone="faint">
            {tx('disease.disclaimer')}
          </Text>
        )}

        <Section title={tx('feedback.question')}>
          {!contributeData && (
            <Card
              tone="alt"
              onPress={() => {
                Haptics.selectionAsync();
                setContributeData(true);
                getServices().feedback.capture(scan).catch(() => {});
              }}
              accessibilityLabel={tx('consent.inlineAsk')}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}>
                <Sparkles size={18} color={c.primary} />
                <Text variant="caption" tone="muted" style={{ flex: 1 }}>
                  {tx('consent.inlineAsk')}
                </Text>
                <Text variant="caption" tone="primary">
                  {tx('consent.turnOn')}
                </Text>
              </View>
            </Card>
          )}
          <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
            {FEEDBACK_OPTIONS.map(({ value, Icon }) => {
              const active = feedback === value;
              return (
                <PressableScale
                  key={value}
                  onPress={() => onFeedback(value)}
                  scaleTo={0.97}
                  accessibilityLabel={tx(`feedback.${value}`)}
                  accessibilityState={{ selected: active }}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: t.spacing.xs,
                    minHeight: t.hit.action,
                    borderRadius: t.radius.control,
                    borderWidth: 1,
                    borderColor: active ? c.primary : c.border,
                    backgroundColor: active ? c.primary : c.surface,
                  }}
                >
                  <Icon size={16} color={active ? c.onPrimary : c.textMuted} />
                  <Text variant="caption" tone={active ? 'onPrimary' : 'muted'} numberOfLines={1}>
                    {tx(`feedback.${value}`)}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
          {feedback && (
            <Text variant="caption" tone="muted">
              {tx('feedback.thanks')}
            </Text>
          )}
        </Section>
      </ScrollView>
    </View>
  );

  function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
      <View style={{ gap: t.spacing.md }}>
        <Text variant="heading">{title}</Text>
        {children}
      </View>
    );
  }

  function IconAction({
    label,
    onPress,
    active,
    children,
  }: {
    label: string;
    onPress: () => void;
    active?: boolean;
    children: React.ReactNode;
  }) {
    return (
      <PressableScale
        onPress={onPress}
        accessibilityLabel={label}
        style={{
          width: 40,
          height: 40,
          borderRadius: t.radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: active ? c.surfaceAlt : 'transparent',
        }}
      >
        {children}
      </PressableScale>
    );
  }
}
