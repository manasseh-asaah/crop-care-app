import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { Camera, ImageIcon, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSteadiness } from '@/features/scan/quality/ImageQualityGuard';

const FRAME = 280;
const ACCENT = '#22C55E';

export default function Scan() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [scanning, setScanning] = useState(false);
  const steady = useSteadiness();
  const line = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(line, { toValue: 1, duration: 2000, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [line]);

  function finishScan() {
    setTimeout(() => {
      setScanning(false);
      router.push('/disease/cassava-mosaic');
    }, 1400);
  }

  async function capture() {
    if (scanning) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setScanning(true);
    try {
      await cameraRef.current?.takePictureAsync({ quality: 0.7 });
    } catch {
      // ignore capture errors in the demo flow
    }
    finishScan();
  }

  async function pickImage() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!res.canceled) {
      setScanning(true);
      finishScan();
    }
  }

  // Permission still loading.
  if (!permission) {
    return <View style={{ flex: 1, backgroundColor: '#000000' }} />;
  }

  // Permission not granted yet — clean prompt.
  if (!permission.granted) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0B0F0D', alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <Pressable onPress={() => router.navigate('/home')} style={[styles.iconBtn, { position: 'absolute', top: insets.top + 10, left: 16 }]}>
          <X size={22} color="#FFFFFF" />
        </Pressable>
        <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: 'rgba(34,197,94,0.15)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(34,197,94,0.4)' }}>
          <Camera size={42} color={ACCENT} />
        </View>
        <Text style={{ color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 22, marginTop: 24, textAlign: 'center' }}>Camera access</Text>
        <Text style={{ color: 'rgba(255,255,255,0.7)', fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8, maxWidth: 300 }}>
          Crop Care needs your camera to scan leaves and diagnose disease.
        </Text>
        <Pressable
          onPress={requestPermission}
          style={{ marginTop: 28, backgroundColor: '#16A34A', paddingVertical: 15, paddingHorizontal: 40, borderRadius: 16 }}
        >
          <Text style={{ color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontSize: 16 }}>Allow camera</Text>
        </Pressable>
      </View>
    );
  }

  const translateY = line.interpolate({ inputRange: [0, 1], outputRange: [0, FRAME] });
  const coach = steady ? 'Fill the frame with one leaf' : 'Hold steady';

  return (
    <View style={{ flex: 1, backgroundColor: '#000000' }}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />

      {/* framing + coaching */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: FRAME, height: FRAME, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' }}>
          <Corner pos={{ top: -1, left: -1 }} borders={{ borderTopWidth: 4, borderLeftWidth: 4 }} radius={{ borderTopLeftRadius: 24 }} />
          <Corner pos={{ top: -1, right: -1 }} borders={{ borderTopWidth: 4, borderRightWidth: 4 }} radius={{ borderTopRightRadius: 24 }} />
          <Corner pos={{ bottom: -1, left: -1 }} borders={{ borderBottomWidth: 4, borderLeftWidth: 4 }} radius={{ borderBottomLeftRadius: 24 }} />
          <Corner pos={{ bottom: -1, right: -1 }} borders={{ borderBottomWidth: 4, borderRightWidth: 4 }} radius={{ borderBottomRightRadius: 24 }} />
          {scanning && (
            <Animated.View style={{ position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: ACCENT, shadowColor: ACCENT, shadowOpacity: 0.9, shadowRadius: 8, transform: [{ translateY }] }} />
          )}
        </View>

        {!scanning && (
          <View style={{ marginTop: 22, alignItems: 'center', gap: 6 }}>
            <View style={{ backgroundColor: steady ? 'rgba(0,0,0,0.45)' : 'rgba(217,119,6,0.9)', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 }}>
              <Text style={{ color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>{coach}</Text>
            </View>
            <Text style={{ color: 'rgba(255,255,255,0.6)', fontFamily: 'Inter_400Regular', fontSize: 12.5 }}>Good light · clean lens</Text>
          </View>
        )}
      </View>

      {/* analyzing banner */}
      {scanning && (
        <View style={{ position: 'absolute', top: insets.top + 20, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(22,163,74,0.95)', paddingHorizontal: 18, paddingVertical: 12, borderRadius: 999 }}>
          <ActivityIndicator color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>Analyzing leaf…</Text>
        </View>
      )}

      {/* close */}
      <Pressable onPress={() => router.navigate('/home')} style={[styles.iconBtn, { position: 'absolute', top: insets.top + 10, left: 16 }]}>
        <X size={22} color="#FFFFFF" />
      </Pressable>

      {/* controls — gallery + shutter, lower */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 44, paddingBottom: insets.bottom + 26, paddingTop: 18 }}>
        <Pressable onPress={pickImage} style={styles.iconBtn}>
          <ImageIcon size={24} color="#FFFFFF" />
        </Pressable>
        <Pressable onPress={capture} disabled={scanning}>
          <View style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: scanning ? ACCENT : '#FFFFFF' }} />
          </View>
        </Pressable>
        <View style={{ width: 52 }} />
      </View>
    </View>
  );
}

function Corner({ pos, borders, radius }: { pos: object; borders: object; radius: object }) {
  return <View style={[{ position: 'absolute', width: 32, height: 32, borderColor: ACCENT }, pos, borders, radius]} />;
}

const styles = StyleSheet.create({
  iconBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
});
