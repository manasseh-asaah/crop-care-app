import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { secureStore } from '../../lib/secureStore';
import { Onboarding } from './Onboarding';
import { SplashScreen } from './SplashScreen';

type Phase = 'splash' | 'onboarding' | 'ready';
const ONBOARDED_KEY = 'cc.onboarded';

export function LaunchGate({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>('splash');
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  useEffect(() => {
    secureStore
      .get(ONBOARDED_KEY)
      .then((v) => setOnboarded(v === '1'))
      .catch(() => setOnboarded(false));
  }, []);

  function afterSplash() {
    setPhase(onboarded ? 'ready' : 'onboarding');
  }

  async function finishOnboarding() {
    try {
      await secureStore.set(ONBOARDED_KEY, '1');
    } catch {
      // non-fatal; user just sees onboarding again next launch
    }
    setPhase('ready');
  }

  return (
    <View style={{ flex: 1 }}>
      {children}
      {phase === 'onboarding' && <Onboarding onFinish={finishOnboarding} />}
      {phase === 'splash' && <SplashScreen onDone={afterSplash} />}
    </View>
  );
}
