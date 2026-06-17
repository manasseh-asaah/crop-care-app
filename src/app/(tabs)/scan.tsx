import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { ImageIcon, Sparkles, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const FRAME = 300;

export default function Scan() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [scanning, setScanning] = useState(false);
  const line = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(line, { toValue: 1, duration: 2000, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [line]);

  function runScan() {
    if (scanning) return;
    setScanning(true);
    setTimeout(() => {
      setScanning(false);
      router.push('/disease/cassava-mosaic');
    }, 3000);
  }

  async function pickImage() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!res.canceled) runScan();
  }

  const translateY = line.interpolate({ inputRange: [0, 1], outputRange: [0, FRAME] });

  return (
    <View style={{ flex: 1, backgroundColor: '#000000' }}>
      {/* simulated camera surface */}
      <View style={{ flex: 1, backgroundColor: '#1F2937', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: FRAME, height: FRAME, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', overflow: 'hidden' }}>
          <Corner pos={{ top: -1, left: -1 }} borders={{ borderTopWidth: 4, borderLeftWidth: 4 }} radius={{ borderTopLeftRadius: 24 }} />
          <Corner pos={{ top: -1, right: -1 }} borders={{ borderTopWidth: 4, borderRightWidth: 4 }} radius={{ borderTopRightRadius: 24 }} />
          <Corner pos={{ bottom: -1, left: -1 }} borders={{ borderBottomWidth: 4, borderLeftWidth: 4 }} radius={{ borderBottomLeftRadius: 24 }} />
          <Corner pos={{ bottom: -1, right: -1 }} borders={{ borderBottomWidth: 4, borderRightWidth: 4 }} radius={{ borderBottomRightRadius: 24 }} />
          {scanning && (
            <Animated.View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                height: 2,
                backgroundColor: '#2563EB',
                shadowColor: '#2563EB',
                shadowOpacity: 0.9,
                shadowRadius: 8,
                transform: [{ translateY }],
              }}
            />
          )}
        </View>
        <Text style={{ color: 'rgba(255,255,255,0.7)', fontFamily: 'Inter_500Medium', fontSize: 14, marginTop: 22 }}>
          Fill the frame with one leaf
        </Text>
      </View>

      {/* analyzing banner */}
      {scanning && (
        <View style={{ position: 'absolute', top: insets.top + 20, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(37,99,235,0.95)', paddingHorizontal: 18, paddingVertical: 12, borderRadius: 999 }}>
          <ActivityIndicator color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>Analyzing leaf…</Text>
        </View>
      )}

      {/* close */}
      <Pressable onPress={() => router.back()} style={{ position: 'absolute', top: insets.top + 10, left: 16, width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' }}>
        <X size={22} color="#FFFFFF" />
      </Pressable>

      {/* controls */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingBottom: insets.bottom + 28, paddingTop: 22, backgroundColor: '#000000' }}>
        <SideButton onPress={pickImage} icon={<ImageIcon size={24} color="#FFFFFF" />} />
        <Pressable onPress={runScan} disabled={scanning}>
          <View style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: scanning ? '#2563EB' : '#FFFFFF' }} />
          </View>
        </Pressable>
        <SideButton onPress={() => {}} icon={<Sparkles size={24} color="#FFFFFF" />} />
      </View>
    </View>
  );
}

function Corner({
  pos,
  borders,
  radius,
}: {
  pos: { top?: number; bottom?: number; left?: number; right?: number };
  borders: object;
  radius: object;
}) {
  return <View style={[{ position: 'absolute', width: 34, height: 34, borderColor: '#2563EB' }, pos, borders, radius]} />;
}

function SideButton({ onPress, icon }: { onPress: () => void; icon: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' }}>
      {icon}
    </Pressable>
  );
}
