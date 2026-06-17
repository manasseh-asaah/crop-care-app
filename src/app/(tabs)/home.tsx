import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { AlertTriangle, Bell, ChevronRight, Cloud, Droplets, ScanLine, Wind } from 'lucide-react-native';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloraMascot } from '@/core/ui/FloraMascot';

const TIPS = [
  'Scan leaves in morning light for the clearest photos.',
  'Remove infected leaves early to slow disease spread.',
  'Rotate crops each season to keep soil healthy.',
  'High humidity raises blight risk — check the weather card.',
];

const RECENT = [
  { id: 'cassava-mosaic', emoji: '🌿', crop: 'Cassava', disease: 'Mosaic disease', time: '2h ago', severity: 'High' },
  { id: 'maize-leaf-spot', emoji: '🌽', crop: 'Maize', disease: 'Leaf spot', time: '5h ago', severity: 'Moderate' },
  { id: 'tomato-healthy', emoji: '🍅', crop: 'Tomato', disease: 'Healthy', time: 'Yesterday', severity: 'Good' },
];

const CROPS = ['All', 'Cashew', 'Cassava', 'Maize', 'Tomato', 'Cocoa'];

const SEVERITY: Record<string, { bg: string; fg: string }> = {
  High: { bg: '#FEE2E2', fg: '#DC2626' },
  Moderate: { bg: '#FEF3C7', fg: '#D97706' },
  Good: { bg: '#DCFCE7', fg: '#16A34A' },
};

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function StaggerCard({ delay, children }: { delay: number; children: ReactNode }) {
  const o = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(20)).current;
  useEffect(() => {
    const tm = setTimeout(() => {
      Animated.parallel([
        Animated.timing(o, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.spring(y, { toValue: 0, friction: 8, tension: 60, useNativeDriver: true }),
      ]).start();
    }, delay);
    return () => clearTimeout(tm);
  }, [delay, o, y]);
  return <Animated.View style={{ opacity: o, transform: [{ translateY: y }] }}>{children}</Animated.View>;
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [crop, setCrop] = useState('All');
  const [tip, setTip] = useState(0);
  const tipOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const id = setInterval(() => {
      Animated.timing(tipOpacity, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => {
        setTip((p) => (p + 1) % TIPS.length);
        Animated.timing(tipOpacity, { toValue: 1, duration: 300, useNativeDriver: true }).start();
      });
    }, 5000);
    return () => clearInterval(id);
  }, [tipOpacity]);

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        {/* header */}
        <LinearGradient colors={['#052E16', '#166534']} style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 22, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={{ color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_500Medium', fontSize: 14 }}>{greeting()}</Text>
              <Text style={{ color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 24 }}>Your farm</Text>
            </View>
            <Pressable style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
              <Bell size={20} color="#FFFFFF" />
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 16, marginTop: 18, padding: 14 }}>
            <Stat label="Health" value="87%" />
            <Divider />
            <Stat label="Scans today" value="12" />
            <Divider />
            <Stat label="Alerts" value="2" />
          </View>
        </LinearGradient>

        <View style={{ padding: 20, gap: 18 }}>
          {/* Flora tip */}
          <StaggerCard delay={100}>
            <View style={cardStyle}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <FloraMascot size={60} expression="happy" />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#16A34A', fontFamily: 'Inter_600SemiBold', fontSize: 13, marginBottom: 3 }}>FLORA’S TIP</Text>
                  <Animated.Text style={{ color: '#374151', fontFamily: 'Inter_500Medium', fontSize: 14, lineHeight: 20, opacity: tipOpacity }}>
                    {TIPS[tip]}
                  </Animated.Text>
                </View>
              </View>
            </View>
          </StaggerCard>

          {/* Quick actions */}
          <StaggerCard delay={200}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable onPress={() => router.push('/scan')} style={{ flex: 1 }}>
                <LinearGradient colors={['#16A34A', '#15803D']} style={{ borderRadius: 18, padding: 18, height: 152, justifyContent: 'space-between' }}>
                  <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                    <ScanLine size={24} color="#FFFFFF" />
                  </View>
                  <View>
                    <Text style={{ color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 18 }}>Scan a leaf</Text>
                    <Text style={{ color: 'rgba(255,255,255,0.85)', fontFamily: 'Inter_400Regular', fontSize: 13, marginTop: 2 }}>Diagnose in seconds</Text>
                  </View>
                </LinearGradient>
              </Pressable>
              <View style={{ flex: 1, gap: 12 }}>
                <MiniAction title="History" onPress={() => router.push('/history')} />
                <MiniAction title="Insights" onPress={() => router.push('/insights')} />
              </View>
            </View>
          </StaggerCard>

          {/* Weather */}
          <StaggerCard delay={300}>
            <View style={cardStyle}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Cloud size={26} color="#2563EB" />
                  <View>
                    <Text style={{ color: '#111827', fontFamily: 'Inter_700Bold', fontSize: 22 }}>28°C</Text>
                    <Text style={{ color: '#6B7280', fontFamily: 'Inter_400Regular', fontSize: 13 }}>Partly cloudy · feels 30°</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 16 }}>
                  <WeatherStat icon={<Droplets size={16} color="#2563EB" />} value="78%" />
                  <WeatherStat icon={<Wind size={16} color="#2563EB" />} value="12km/h" />
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEF9C3', borderColor: '#FDE047', borderWidth: 1, borderRadius: 12, padding: 10, marginTop: 14 }}>
                <AlertTriangle size={16} color="#A16207" />
                <Text style={{ flex: 1, color: '#854D0E', fontFamily: 'Inter_500Medium', fontSize: 12.5, lineHeight: 17 }}>
                  High humidity — blight risk is elevated. Inspect tomato and cocoa.
                </Text>
              </View>
            </View>
          </StaggerCard>

          {/* Recent detections */}
          <StaggerCard delay={400}>
            <View style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: '#111827', fontFamily: 'Inter_700Bold', fontSize: 17 }}>Recent detections</Text>
                <Pressable onPress={() => router.push('/history')}>
                  <Text style={{ color: '#2563EB', fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>See all</Text>
                </Pressable>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
                {CROPS.map((c) => (
                  <Pressable key={c} onPress={() => setCrop(c)}>
                    <View style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: crop === c ? '#16A34A' : '#FFFFFF', borderWidth: 1, borderColor: crop === c ? '#16A34A' : '#E5E7EB' }}>
                      <Text style={{ color: crop === c ? '#FFFFFF' : '#374151', fontFamily: 'Inter_500Medium', fontSize: 13 }}>{c}</Text>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
              {RECENT.map((r) => {
                const sev = SEVERITY[r.severity];
                return (
                  <Pressable key={r.id} onPress={() => router.push(`/disease/${r.id}`)}>
                    <View style={[cardStyle, { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }]}>
                      <View style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontSize: 24 }}>{r.emoji}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: '#111827', fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{r.disease}</Text>
                        <Text style={{ color: '#6B7280', fontFamily: 'Inter_400Regular', fontSize: 13 }}>{r.crop} · {r.time}</Text>
                      </View>
                      <View style={{ backgroundColor: sev.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                        <Text style={{ color: sev.fg, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{r.severity}</Text>
                      </View>
                      <ChevronRight size={18} color="#9CA3AF" />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </StaggerCard>
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 20 }}>{value}</Text>
      <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 }}>{label}</Text>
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
      <Text style={{ color: '#374151', fontFamily: 'Inter_500Medium', fontSize: 12 }}>{value}</Text>
    </View>
  );
}

function MiniAction({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#111827', fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{title}</Text>
      </View>
    </Pressable>
  );
}

const cardStyle = {
  backgroundColor: '#FFFFFF',
  borderRadius: 18,
  padding: 16,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.05,
  shadowRadius: 8,
  elevation: 2,
} as const;
