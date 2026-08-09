import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AlertTriangle, Bell, ChevronRight, Cloud, Droplets, Menu, ScanLine, ShieldAlert, Wind } from 'lucide-react-native';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReducedMotion } from '@/core/hooks/useReducedMotion';
import { gradients, severityColors } from '@/core/theme/tokens';
import { useCard, useTheme } from '@/core/theme/useTheme';
import type { Scan, Treatment } from '@/core/types';
import { FloraMascot } from '@/core/ui/FloraMascot';
import { PressableScale } from '@/core/ui/PressableScale';
import { ScanThumb } from '@/core/ui/ScanThumb';
import { Stagger } from '@/core/ui/Stagger';
import { RISK_SEVERITY, unhandledCount, unhandledRisks, useFarmAlerts } from '@/features/alerts/useFarmAlerts';
import { useAuth } from '@/features/auth/AuthProvider';
import { summarize } from '@/features/diagnosis/content';
import { useDrawer } from '@/features/drawer/DrawerContext';
import { useWeather } from '@/features/enrichment/useWeather';
import { computeInsights } from '@/features/insights/stats';
import { waitingCrops } from '@/features/treatments/safety';
import { listScans, listTreatments } from '@/lib/db';

function displayName(email: string | undefined): string | null {
  if (!email) return null;
  const handle = email.split('@')[0].split(/[._-]/)[0];
  return handle ? handle.charAt(0).toUpperCase() + handle.slice(1) : null;
}

const CROPS = ['all', 'cashew', 'cassava', 'maize', 'tomato', 'cocoa'];

// Health is scored over a rolling window rather than all time.
const HEALTH_WINDOW_DAYS = 7;

// How long a tip stays up before the next one. Long enough to finish reading
// a full sentence in a second language, outdoors.
const TIP_INTERVAL_MS = 12000;

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function greetingKey() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}


export default function Home() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const drawer = useDrawer();
  const { t: tx } = useTranslation();
  const tips = tx('home.tips', { returnObjects: true }) as string[];
  const [crop, setCrop] = useState('all');
  const [tip, setTip] = useState(0);
  const [scans, setScans] = useState<Scan[]>([]);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const weather = useWeather();
  const alerts = useFarmAlerts();
  const { session } = useAuth();
  const owner = session.userId ?? 'guest';
  const reduced = useReducedMotion();
  const tipOpacity = useRef(new Animated.Value(1)).current;
  const badgePulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(badgePulse, { toValue: 1.45, duration: 700, useNativeDriver: true }),
        Animated.timing(badgePulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [badgePulse, reduced]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listScans(owner).then((s) => {
        if (active) setScans(s);
      });
      listTreatments(owner).then((r) => {
        if (active) setTreatments(r);
      });
      return () => {
        active = false;
      };
    }, [owner]),
  );

  useEffect(() => {
    // Reduced motion means no cross-fade, and no self-advancing text either:
    // motion sensitivity aside, content that moves on its own is the problem.
    if (reduced) return;
    const id = setInterval(() => {
      Animated.timing(tipOpacity, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => {
        setTip((p) => (p + 1) % tips.length);
        Animated.timing(tipOpacity, { toValue: 1, duration: 300, useNativeDriver: true }).start();
      });
    }, TIP_INTERVAL_MS);
    return () => clearInterval(id);
  }, [tipOpacity, tips.length, reduced]);

  const card = useCard();

  const w = weather.data;
  const temp = w?.temperatureC != null ? `${w.temperatureC}°C` : '—';
  const conditionLine = w?.conditionKey
    ? `${tx(`weather.conditions.${w.conditionKey}`)}${w.feelsLikeC != null ? ` · ${tx('weather.feelsLike', { temp: w.feelsLikeC })}` : ''}`
    : tx('weather.conditions.unknown');
  const humidityLabel = w?.humidity != null ? `${w.humidity}%` : '—';
  const windLabel = w?.windKph != null ? `${w.windKph}km/h` : '—';
  const highHumidity = (w?.humidity ?? 0) >= 80;

  // Real stats + crop-filtered recents from the account's scans.
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const items = scans.map((s) => ({ scan: s, sum: summarize(s) }));
  const scansToday = items.filter((x) => new Date(x.scan.createdAt) >= startOfToday).length;
  // Same source the alerts screen reads, so the badge always matches the list.
  // Warnings already acted on do not count against the farmer.
  const alertCount = unhandledCount(alerts.data);
  // Scored over the last 7 days. An all-time score never moves once a farmer
  // has any history, so it stops reflecting whether things are improving.
  const health = computeInsights(scans, HEALTH_WINDOW_DAYS).healthScore;
  const healthLabel = health == null ? '—' : `${health}%`;
  const recent = (crop === 'all' ? items : items.filter((x) => x.sum.crop.toLowerCase() === crop)).slice(0, 4);
  const waiting = waitingCrops(treatments);
  const risks = unhandledRisks(alerts.data);

  const greetingText = tx(`home.greeting.${greetingKey()}`);
  const name = displayName(session.email);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style="light" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        <LinearGradient colors={gradients.header} style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 22, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <PressableScale onPress={drawer.toggle} accessibilityLabel={tx('a11y.openMenu')} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
              <Menu size={22} color="#FFFFFF" />
            </PressableScale>
            <View style={{ flex: 1, alignItems: 'center' }}>
              {name ? (
                <>
                  <Text style={{ color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_500Medium', fontSize: 14 }}>{greetingText}</Text>
                  <Text style={{ color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 24 }} numberOfLines={1}>{name}</Text>
                </>
              ) : (
                <Text style={{ color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 22 }}>{greetingText}</Text>
              )}
            </View>
            <PressableScale onPress={() => router.push('/alerts')} accessibilityLabel={tx('a11y.notifications')} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
              <Bell size={20} color="#FFFFFF" />
              {alertCount > 0 && (
                <Animated.View style={{ position: 'absolute', top: 9, right: 10, width: 9, height: 9, borderRadius: 5, backgroundColor: '#FCD34D', borderWidth: 1.5, borderColor: 'rgba(0,0,0,0.2)', transform: [{ scale: badgePulse }] }} />
              )}
            </PressableScale>
          </View>

          <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 16, marginTop: 18, padding: 14 }}>
            <Stat label={tx('home.stats.health')} value={healthLabel} />
            <Divider />
            <Stat label={tx('home.stats.scansToday')} value={String(scansToday)} />
            <Divider />
            <Pressable onPress={() => router.push('/alerts')} accessibilityRole="button" accessibilityLabel={tx('alerts.title')} style={{ flex: 1 }}>
              <Stat label={tx('home.stats.alerts')} value={String(alertCount)} />
            </Pressable>
          </View>
        </LinearGradient>

        <View style={{ padding: 20, gap: 18 }}>
          <Stagger delay={100}>
            <View style={card}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <FloraMascot size={60} expression="happy" />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.primaryText, fontFamily: 'Inter_600SemiBold', fontSize: 13, marginBottom: 3 }}>{tx('home.floraTip')}</Text>
                  <Animated.Text style={{ color: c.text, fontFamily: 'Inter_500Medium', fontSize: 14, lineHeight: 20, opacity: tipOpacity }}>
                    {tips[tip]}
                  </Animated.Text>
                </View>
              </View>
            </View>
          </Stagger>

          <Stagger delay={200}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <PressableScale onPress={() => router.push('/scan')} haptic="medium" style={{ flex: 1 }}>
                <LinearGradient colors={[c.primary, c.primaryDark]} style={{ borderRadius: 18, padding: 18, height: 152, justifyContent: 'space-between' }}>
                  <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                    <ScanLine size={24} color="#FFFFFF" />
                  </View>
                  <View>
                    <Text numberOfLines={2} style={{ color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 18 }}>{tx('home.scanLeaf')}</Text>
                    {/* "Diagnose in seconds" is 39 characters in Twi, so this
                        clips rather than pushing the card out of shape. */}
                    <Text numberOfLines={2} style={{ color: 'rgba(255,255,255,0.85)', fontFamily: 'Inter_400Regular', fontSize: 13, marginTop: 2 }}>{tx('home.diagnoseSeconds')}</Text>
                  </View>
                </LinearGradient>
              </PressableScale>
              <View style={{ flex: 1, gap: 12 }}>
                <MiniAction title={tx('home.history')} onPress={() => router.push('/history')} />
                <MiniAction title={tx('home.insights')} onPress={() => router.push('/insights')} />
              </View>
            </View>
          </Stagger>

          <Stagger delay={300}>
            <View style={card}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Cloud size={26} color={c.info} />
                  <View>
                    <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 22 }}>{temp}</Text>
                    <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{conditionLine}</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 16 }}>
                  <WeatherStat icon={<Droplets size={16} color={c.info} />} value={humidityLabel} />
                  <WeatherStat icon={<Wind size={16} color={c.info} />} value={windLabel} />
                </View>
              </View>
              {highHumidity && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.warningBg, borderColor: c.warning, borderWidth: 1, borderRadius: 12, padding: 10, marginTop: 14 }}>
                  <AlertTriangle size={16} color={c.warning} />
                  <Text style={{ flex: 1, color: c.warningFg, fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 17 }}>
                    {tx('weather.risk')}
                  </Text>
                </View>
              )}
            </View>
          </Stagger>

          {/* Forecasting, surfaced. Behind the bell it was a feature a farmer
              had to already know about; the whole point is arriving unasked.
              Only rendered when something is actually at risk. */}
          {risks.length > 0 && (
            <Stagger delay={330}>
              <PressableScale onPress={() => router.push('/alerts')} accessibilityLabel={tx('alerts.homeTitle')} style={{ ...card, borderColor: severityColors(RISK_SEVERITY[risks[0].riskLevel], c).fg, gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <AlertTriangle size={20} color={severityColors(RISK_SEVERITY[risks[0].riskLevel], c).fg} />
                  <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx('alerts.homeTitle')}</Text>
                  <ChevronRight size={18} color={c.textFaint} />
                </View>
                {risks.slice(0, 2).map((r) => {
                  const sev = RISK_SEVERITY[r.riskLevel];
                  const sc = severityColors(sev, c);
                  return (
                    <View key={r.id} style={{ gap: 3 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_500Medium', fontSize: 14 }} numberOfLines={1}>
                          {tx(`crops.${r.crop}`)} — {tx(`diseaseNames.${r.disease}`)}
                        </Text>
                        <View style={{ backgroundColor: sc.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}>
                          <Text style={{ color: sc.fg, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{tx(`severity.${sev}`)}</Text>
                        </View>
                      </View>
                      <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 }} numberOfLines={2}>
                        {tx(`alerts.rules.${r.messageKey}`)}
                      </Text>
                    </View>
                  );
                })}
                {risks.length > 2 && (
                  <Text style={{ color: c.infoFg, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>
                    {tx('alerts.homeMore', { count: risks.length - 2 })}
                  </Text>
                )}
              </PressableScale>
            </Stagger>
          )}

          {/* Only shown while something is actually inside its interval, so it
              never becomes furniture the farmer stops reading. */}
          {waiting.length > 0 && (
            <Stagger delay={350}>
              <PressableScale onPress={() => router.push('/treatments')} style={{ ...card, borderColor: c.warning, gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <ShieldAlert size={20} color={c.warning} />
                  <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx('treatments.harvestSafety')}</Text>
                  <ChevronRight size={18} color={c.textFaint} />
                </View>
                {waiting.slice(0, 3).map((s) => (
                  <Text key={s.crop} style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>
                    {tx(`crops.${s.crop}`, { defaultValue: s.crop })} · {tx('treatments.waitDays', { count: s.daysToHarvest })}
                  </Text>
                ))}
              </PressableScale>
            </Stagger>
          )}

          <Stagger delay={400}>
            <View style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 17 }}>{tx('home.recentDetections')}</Text>
                <Pressable
                  onPress={() => router.push('/history')}
                  accessibilityRole="button"
                  accessibilityLabel={tx('common.seeAll')}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <Text style={{ color: c.infoFg, fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>{tx('common.seeAll')}</Text>
                </Pressable>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
                {CROPS.map((cr) => (
                  <Pressable key={cr} onPress={() => setCrop(cr)}>
                    <View style={{ paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', borderRadius: 999, backgroundColor: crop === cr ? c.primary : c.surface, borderWidth: 1, borderColor: crop === cr ? c.primary : c.border }}>
                      <Text style={{ color: crop === cr ? c.onPrimary : c.textMuted, fontFamily: 'Inter_500Medium', fontSize: 13 }}>{tx(`crops.${cr}`)}</Text>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
              {recent.length === 0 ? (
                <View style={{ ...card, alignItems: 'center', paddingVertical: 22 }}>
                  <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 14, textAlign: 'center' }}>{tx(crop === 'all' ? 'home.recentEmpty' : 'home.recentEmptyCrop')}</Text>
                </View>
              ) : (
                recent.map(({ scan, sum }) => {
                  const sc = severityColors(sum.severity, c);
                  return (
                    <PressableScale key={scan.id} onPress={() => router.push(`/disease/${scan.id}`)} style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
                      <ScanThumb uri={scan.imageUri} crop={sum.crop} size={46} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx(sum.nameKey, { defaultValue: sum.name })}</Text>
                        <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{tx(sum.cropKey, { defaultValue: sum.crop })} · {timeLabel(scan.createdAt)}</Text>
                      </View>
                      <View style={{ backgroundColor: sc.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                        <Text style={{ color: sc.fg, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{tx(`severity.${sum.severity}`)}</Text>
                      </View>
                      <ChevronRight size={18} color={c.textFaint} />
                    </PressableScale>
                  );
                })
              )}
            </View>
          </Stagger>
        </View>
      </ScrollView>
    </View>
  );

  // Twi labels run two to three times longer than the English ("Scans today"
  // becomes "Scan ahorow a ɛwɔ hɔ nnɛ"), so the label wraps to two lines and
  // shrinks rather than overflowing its third of the row.
  function Stat({ label, value }: { label: string; value: string }) {
    return (
      <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 4 }}>
        <Text style={{ color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 20 }}>{value}</Text>
        <Text
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={{ color: 'rgba(255,255,255,0.75)', fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2, textAlign: 'center' }}
        >
          {label}
        </Text>
      </View>
    );
  }

  function Divider() {
    return <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.18)' }} />;
  }

  function WeatherStat({ icon, value }: { icon: ReactNode; value: string }) {
    return (
      <View style={{ alignItems: 'center', gap: 3 }}>
        {icon}
        <Text style={{ color: c.textMuted, fontFamily: 'Inter_500Medium', fontSize: 12 }}>{value}</Text>
      </View>
    );
  }

  function MiniAction({ title, onPress }: { title: string; onPress: () => void }) {
    return (
      <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={{ flex: 1, backgroundColor: c.surface, borderRadius: 18, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center', minHeight: 70, paddingHorizontal: 10, paddingVertical: 8 }}>
        <Text numberOfLines={2} style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15, textAlign: 'center' }}>{title}</Text>
      </PressableScale>
    );
  }
}
