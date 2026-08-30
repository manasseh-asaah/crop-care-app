import { useIsFocused } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Camera, Flashlight, FlashlightOff, ImageIcon, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReducedMotion } from '@/core/hooks/useReducedMotion';
import { palette, radius, spacing } from '@/core/theme/tokens';
import type { Scan as ScanRecord } from '@/core/types';
import { Button, Text } from '@/core/ui';
import { assessImage } from '@/features/scan/quality/assessImage';
import { useSteadiness } from '@/features/scan/quality/ImageQualityGuard';
import { crash } from '@/lib/crash';
import { insertScan, newId } from '@/lib/db';
import { persistScanPhoto } from '@/lib/photos';
import { getServices } from '@/services/registry';

const DIAGNOSE_TIMEOUT_MS = 20000;
// Long enough to read a full sentence in a second language, outdoors.
const ERROR_VISIBLE_MS = 8000;

// The camera is its own world: a dark surface over a live preview, not the
// app's page ground, so these few colours are fixed rather than themed.
const ACCENT = palette.green500;
const SCRIM = 'rgba(0,0,0,0.45)';
const WHITE = '#FFFFFF';

export default function Scan() {
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const router = useRouter();
  const { t: tx } = useTranslation();
  const reduced = useReducedMotion();
  const isFocused = useIsFocused();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [torch, setTorch] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [zoom, setZoom] = useState(0);
  const zoomBase = useRef(0);
  const steady = useSteadiness();
  const sweep = useRef(new Animated.Value(0)).current;

  // Two-finger pinch drives the camera zoom (capped: extreme zoom kills detail).
  const pinch = Gesture.Pinch()
    .runOnJS(true)
    .onStart(() => {
      zoomBase.current = zoom;
    })
    .onUpdate((e) => {
      const next = zoomBase.current + (e.scale - 1) * 0.3;
      setZoom(Math.min(0.5, Math.max(0, next)));
    });

  // Turn the torch off when leaving the screen (the camera is released too).
  useEffect(() => {
    if (!isFocused) setTorch(false);
  }, [isFocused]);

  // Clear a capture error once it has been read, so a stale warning does not
  // sit over the viewfinder after the farmer has already moved into the light.
  useEffect(() => {
    if (!errorMsg) return;
    const id = setTimeout(() => setErrorMsg(null), ERROR_VISIBLE_MS);
    return () => clearTimeout(id);
  }, [errorMsg]);

  useEffect(() => {
    if (reduced || !scanning) return;
    const loop = Animated.loop(
      Animated.timing(sweep, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    );
    sweep.setValue(0);
    loop.start();
    return () => loop.stop();
  }, [sweep, reduced, scanning]);

  async function runDiagnosis(uri: string) {
    setErrorMsg(null);
    setScanning(true);
    getServices().analytics.track('scan_started');
    try {
      // Cheap dark/blur check first: specific coaching beats a wrong diagnosis.
      const verdict = await assessImage(uri);
      if (verdict !== 'ok') {
        setScanning(false);
        setErrorMsg(tx(verdict === 'too-dark' ? 'scan.tooDark' : 'scan.tooBlurry'));
        getServices().analytics.track('scan_blocked', { reason: verdict });
        return;
      }
      const result = await Promise.race([
        getServices().diagnosis.diagnose({ uri }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('diagnose-timeout')), DIAGNOSE_TIMEOUT_MS)),
      ]);
      if (result.status === 'error') {
        setScanning(false);
        // "Try again" is only honest when another photo could succeed.
        const models = result.reason === 'models-unavailable';
        setErrorMsg(tx(models ? 'scan.modelsUnavailable' : 'scan.failed'));
        getServices().analytics.track('scan_failed', { reason: result.reason ?? 'result_error' });
        return;
      }
      const id = newId();
      const storedUri = await persistScanPhoto(uri, id);
      const scan: ScanRecord = {
        id,
        createdAt: new Date().toISOString(),
        imageUri: storedUri,
        result,
        synced: false,
      };
      await insertScan(scan);
      const det = result.detections[0];
      getServices().analytics.track('scan_succeeded', { crop: det?.crop ?? '', disease: det?.disease ?? '' });
      getServices().sync.syncNow().catch(() => {}); // backs up when signed in; no-op as guest
      getServices().feedback.capture(scan).catch(() => {}); // opt-in data flywheel; no-op without consent
      setScanning(false);
      router.replace(`/disease/${scan.id}`);
    } catch (e) {
      crash.captureException(e, { where: 'runDiagnosis' });
      setScanning(false);
      setErrorMsg(tx('scan.failed'));
      getServices().analytics.track('scan_failed', { reason: 'exception' });
    }
  }

  async function capture() {
    if (scanning) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    let uri: string | undefined;
    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 0.7, shutterSound: false });
      uri = photo?.uri;
    } catch {
      // fall through to the error message below
    }
    if (!uri) {
      setErrorMsg(tx('scan.failed'));
      return;
    }
    await runDiagnosis(uri);
  }

  async function pickImage() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (res.canceled) return;
    const uri = res.assets[0]?.uri;
    if (uri) await runDiagnosis(uri);
  }

  if (!permission) {
    return <View style={{ flex: 1, backgroundColor: '#000000' }} />;
  }

  if (!permission.granted) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0B0F0D', alignItems: 'center', justifyContent: 'center', padding: spacing.xxl }}>
        <StatusBar style="light" />
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={tx('a11y.closeCamera')}
          style={[styles.iconBtn, { position: 'absolute', top: insets.top + spacing.md, left: spacing.lg }]}
        >
          <X size={22} color={WHITE} />
        </Pressable>
        <View
          style={{
            width: 96,
            height: 96,
            borderRadius: radius.pill,
            backgroundColor: 'rgba(34,197,94,0.15)',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: 'rgba(34,197,94,0.4)',
          }}
        >
          <Camera size={42} color={ACCENT} />
        </View>
        <Text variant="title" color={WHITE} center style={{ marginTop: spacing.xl }}>
          {tx('scan.permissionTitle')}
        </Text>
        <Text variant="body" color="rgba(255,255,255,0.75)" center style={{ marginTop: spacing.sm, maxWidth: 300 }}>
          {tx('scan.permissionBody')}
        </Text>
        <View style={{ marginTop: spacing.xl, alignSelf: 'stretch', paddingHorizontal: spacing.xxl }}>
          <Button title={tx('scan.allowCamera')} size="lg" onPress={requestPermission} />
        </View>
      </View>
    );
  }

  // Framing window, sized to the screen with breathing room top and bottom.
  const frameLeft = 22;
  const frameW = W - frameLeft * 2;
  const frameTop = insets.top + 86;
  const frameH = Math.max(280, H - frameTop - (insets.bottom + 196));
  const frameBottom = frameTop + frameH;
  const RADIUS = 26;

  const sweepY = sweep.interpolate({ inputRange: [0, 1], outputRange: [-90, frameH - 10] });
  const coach = steady ? tx('scan.coachGetClose') : tx('scan.holdSteady');

  return (
    <GestureDetector gesture={pinch}>
      <View style={{ flex: 1, backgroundColor: '#000000' }}>
        <StatusBar style="light" />
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          active={isFocused}
          enableTorch={torch}
          zoom={zoom}
          animateShutter={false}
        />

        {/* dim surround (spotlight the frame) */}
        <View style={{ position: 'absolute', left: 0, top: 0, width: W, height: frameTop, backgroundColor: SCRIM }} />
        <View style={{ position: 'absolute', left: 0, top: frameBottom, width: W, height: H - frameBottom, backgroundColor: SCRIM }} />
        <View style={{ position: 'absolute', left: 0, top: frameTop, width: frameLeft, height: frameH, backgroundColor: SCRIM }} />
        <View style={{ position: 'absolute', left: frameLeft + frameW, top: frameTop, width: W - frameLeft - frameW, height: frameH, backgroundColor: SCRIM }} />

        {/* frame */}
        <View
          style={{
            position: 'absolute',
            left: frameLeft,
            top: frameTop,
            width: frameW,
            height: frameH,
            borderRadius: RADIUS,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.22)',
            overflow: 'hidden',
          }}
        >
          <Corner style={{ top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: RADIUS }} />
          <Corner style={{ top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: RADIUS }} />
          <Corner style={{ bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: RADIUS }} />
          <Corner style={{ bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: RADIUS }} />
          {scanning && !reduced && (
            <Animated.View style={{ position: 'absolute', left: 0, right: 0, height: 90, transform: [{ translateY: sweepY }] }}>
              <LinearGradient colors={['transparent', 'rgba(34,197,94,0.28)', 'transparent']} style={{ flex: 1 }} />
            </Animated.View>
          )}
          {scanning && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.18)' }]} />}
        </View>

        {/* error above, coaching below: the farmer needs to know what went wrong
            and still needs the framing guidance while they fix it. */}
        {!scanning && (
          <View style={{ position: 'absolute', top: frameBottom + spacing.lg, left: 0, right: 0, alignItems: 'center', gap: spacing.sm }}>
            {errorMsg && (
              <View
                accessibilityLiveRegion="assertive"
                accessibilityRole="alert"
                style={{
                  backgroundColor: 'rgba(220,38,38,0.95)',
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm,
                  borderRadius: radius.pill,
                  maxWidth: W - 48,
                }}
              >
                <Text variant="label" color={WHITE} center>
                  {errorMsg}
                </Text>
              </View>
            )}
            <View
              style={{
                backgroundColor: steady ? 'rgba(0,0,0,0.55)' : 'rgba(217,119,6,0.95)',
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                borderRadius: radius.pill,
              }}
            >
              <Text variant="label" color={WHITE}>
                {coach}
              </Text>
            </View>
            <Text variant="caption" color="rgba(255,255,255,0.7)">
              {tx('scan.lightLens')}
            </Text>
          </View>
        )}

        {/* analyzing banner */}
        {scanning && (
          <View
            accessibilityLiveRegion="polite"
            accessibilityRole="progressbar"
            accessibilityLabel={tx('scan.analyzing')}
            style={{
              position: 'absolute',
              top: insets.top + spacing.xl,
              alignSelf: 'center',
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              backgroundColor: 'rgba(22,163,74,0.95)',
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.md,
              borderRadius: radius.pill,
            }}
          >
            <ActivityIndicator color={WHITE} />
            <Text variant="label" color={WHITE}>
              {tx('scan.analyzing')}
            </Text>
          </View>
        )}

        {/* top controls: close (left) + torch (right) */}
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={tx('a11y.closeCamera')}
          style={[styles.iconBtn, { position: 'absolute', top: insets.top + spacing.md, left: spacing.lg }]}
        >
          <X size={22} color={WHITE} />
        </Pressable>
        <Pressable
          onPress={() => setTorch((v) => !v)}
          accessibilityRole="switch"
          accessibilityLabel={tx('a11y.toggleTorch')}
          accessibilityState={{ checked: torch }}
          style={[
            styles.iconBtn,
            { position: 'absolute', top: insets.top + spacing.md, right: spacing.lg },
            torch && { backgroundColor: ACCENT },
          ]}
        >
          {torch ? <Flashlight size={22} color="#06210F" /> : <FlashlightOff size={22} color={WHITE} />}
        </Pressable>

        {/* bottom controls: gallery + shutter */}
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 44,
            paddingBottom: insets.bottom + spacing.xl,
            paddingTop: spacing.lg,
          }}
        >
          <Pressable
            onPress={pickImage}
            accessibilityRole="button"
            accessibilityLabel={tx('a11y.chooseFromGallery')}
            style={styles.iconBtn}
          >
            <ImageIcon size={24} color={WHITE} />
          </Pressable>
          <Pressable
            onPress={capture}
            disabled={scanning}
            accessibilityRole="button"
            accessibilityLabel={tx('a11y.scanLeaf')}
            accessibilityState={{ disabled: scanning, busy: scanning }}
          >
            <View
              style={{
                width: 80,
                height: 80,
                borderRadius: radius.pill,
                borderWidth: 4,
                borderColor: WHITE,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View style={{ width: 62, height: 62, borderRadius: radius.pill, backgroundColor: scanning ? ACCENT : WHITE }} />
            </View>
          </Pressable>
          <View style={{ width: 52 }} />
        </View>
      </View>
    </GestureDetector>
  );
}

function Corner({ style }: { style: object }) {
  return <View style={[{ position: 'absolute', width: 30, height: 30, borderColor: ACCENT }, style]} />;
}

const styles = StyleSheet.create({
  iconBtn: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
