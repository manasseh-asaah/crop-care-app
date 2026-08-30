import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';

import { useReducedMotion } from '../hooks/useReducedMotion';

type Expression = 'happy' | 'excited' | 'thinking' | 'sleepy';

interface Props {
  size?: number;
  expression?: Expression;
  /**
   * Flora holds still by default. Ambient motion on a screen a farmer is
   * reading is noise, so she only breathes where the moment is hers alone —
   * the startup screen, an empty state waiting for its first scan.
   */
  animate?: boolean;
}

const EYE_H: Record<Expression, number> = { happy: 0.16, excited: 0.18, thinking: 0.13, sleepy: 0.05 };
const MOUTH: Record<Expression, { w: number; h: number }> = {
  happy: { w: 0.3, h: 0.15 },
  excited: { w: 0.32, h: 0.18 },
  thinking: { w: 0.22, h: 0.13 },
  sleepy: { w: 0.26, h: 0.12 },
};

export function FloraMascot({ size = 80, expression = 'happy', animate = false }: Props) {
  const float = useRef(new Animated.Value(0)).current;
  const leaf = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(1)).current;
  const bounce = useRef(new Animated.Value(1)).current;
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!animate || reduced) return;
    const sin = Easing.inOut(Easing.sin);
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 1600, easing: sin, useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 1600, easing: sin, useNativeDriver: true }),
      ]),
    );
    const leafLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(leaf, { toValue: 1, duration: 1100, easing: sin, useNativeDriver: true }),
        Animated.timing(leaf, { toValue: 0, duration: 1100, easing: sin, useNativeDriver: true }),
      ]),
    );
    floatLoop.start();
    leafLoop.start();

    let bounceLoop: Animated.CompositeAnimation | undefined;
    if (expression === 'excited') {
      bounceLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(bounce, { toValue: 1.08, duration: 300, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
          Animated.timing(bounce, { toValue: 1, duration: 300, easing: Easing.in(Easing.back(2)), useNativeDriver: true }),
        ]),
      );
      bounceLoop.start();
    }

    let timer: ReturnType<typeof setTimeout>;
    const doBlink = () => {
      Animated.sequence([
        Animated.timing(blink, { toValue: 0.08, duration: 60, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 1, duration: 60, useNativeDriver: true }),
      ]).start();
      timer = setTimeout(doBlink, 3200 + Math.random() * 1500);
    };
    timer = setTimeout(doBlink, 2000);

    return () => {
      floatLoop.stop();
      leafLoop.stop();
      bounceLoop?.stop();
      clearTimeout(timer);
    };
  }, [animate, expression, blink, bounce, float, leaf, reduced]);

  const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
  const shadowScale = float.interpolate({ inputRange: [0, 1], outputRange: [1, 0.78] });
  const leafRotate = leaf.interpolate({ inputRange: [0, 1], outputRange: ['-18deg', '18deg'] });

  const eyeH = EYE_H[expression] * size;
  const eyeW = size * 0.13;
  const mouth = MOUTH[expression];

  const Eye = () => (
    <Animated.View
      style={{
        width: eyeW,
        height: eyeH,
        borderRadius: eyeW / 2,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scaleY: blink }],
      }}
    >
      <View style={{ width: size * 0.07, height: size * 0.07, borderRadius: size * 0.035, backgroundColor: '#1A2E05' }}>
        <View
          style={{
            position: 'absolute',
            top: size * 0.012,
            right: size * 0.012,
            width: size * 0.022,
            height: size * 0.022,
            borderRadius: size * 0.011,
            backgroundColor: '#FFFFFF',
          }}
        />
      </View>
    </Animated.View>
  );

  return (
    <View style={{ width: size * 1.15, alignItems: 'center' }}>
      <Animated.View style={{ alignItems: 'center', transform: [{ translateY }, { scale: bounce }] }}>
        {/* leaf crown */}
        <Animated.View style={{ position: 'absolute', top: -size * 0.16, zIndex: 3, transform: [{ rotate: leafRotate }] }}>
          <View
            style={{
              width: size * 0.22,
              height: size * 0.3,
              backgroundColor: '#22C55E',
              borderTopLeftRadius: size * 0.2,
              borderTopRightRadius: size * 0.2,
              borderBottomLeftRadius: size * 0.2,
              borderBottomRightRadius: 0,
              transform: [{ rotate: '-20deg' }],
              alignItems: 'center',
            }}
          >
            <View style={{ width: 2, height: size * 0.18, backgroundColor: '#16A34A', marginTop: size * 0.05, borderRadius: 1 }} />
          </View>
        </Animated.View>

        {/* body */}
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: '#16A34A',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#14532D',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.4,
            shadowRadius: 6,
            elevation: 6,
          }}
        >
          {/* face */}
          <View
            style={{
              width: size * 0.76,
              height: size * 0.76,
              borderRadius: size * 0.38,
              backgroundColor: '#4ADE80',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* blush */}
            <View
              style={{
                position: 'absolute',
                bottom: size * 0.18,
                left: size * 0.06,
                width: size * 0.12,
                height: size * 0.07,
                borderRadius: size * 0.06,
                backgroundColor: 'rgba(255,100,100,0.35)',
              }}
            />
            <View
              style={{
                position: 'absolute',
                bottom: size * 0.18,
                right: size * 0.06,
                width: size * 0.12,
                height: size * 0.07,
                borderRadius: size * 0.06,
                backgroundColor: 'rgba(255,100,100,0.35)',
              }}
            />

            <View style={{ flexDirection: 'row', gap: size * 0.12, marginBottom: size * 0.05 }}>
              <Eye />
              <Eye />
            </View>
            <View
              style={{
                width: mouth.w * size,
                height: mouth.h * size,
                backgroundColor: '#1A2E05',
                borderTopLeftRadius: 3,
                borderTopRightRadius: 3,
                borderBottomLeftRadius: size,
                borderBottomRightRadius: size,
                marginLeft: expression === 'thinking' ? size * 0.06 : 0,
              }}
            />
          </View>
        </View>

        {/* feet */}
        <View style={{ flexDirection: 'row', gap: size * 0.12, marginTop: -size * 0.03 }}>
          <View style={{ width: size * 0.22, height: size * 0.12, borderRadius: size * 0.06, backgroundColor: '#15803D' }} />
          <View style={{ width: size * 0.22, height: size * 0.12, borderRadius: size * 0.06, backgroundColor: '#15803D' }} />
        </View>
      </Animated.View>

      {/* ground shadow */}
      <Animated.View
        style={{
          width: size * 0.6,
          height: size * 0.12,
          borderRadius: size * 0.06,
          backgroundColor: 'rgba(0,0,0,0.12)',
          marginTop: size * 0.05,
          transform: [{ scaleX: shadowScale }, { scaleY: shadowScale }],
        }}
      />
    </View>
  );
}
