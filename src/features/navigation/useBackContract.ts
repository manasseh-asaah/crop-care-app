// Android back, in the order a farmer expects it: a sub-tab returns to Home,
// and Home asks once before it lets go of the app. This used to live inside the
// drawer; the drawer is gone but the contract still has to hold.

import { usePathname, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { BackHandler, Platform, ToastAndroid } from 'react-native';

const TAB_ROUTES = ['/home', '/history', '/sprays', '/insights'];
const CONFIRM_WINDOW_MS = 2000;

export function useBackContract(exitPrompt: string) {
  const router = useRouter();
  const pathname = usePathname();
  const lastBack = useRef(0);

  useEffect(() => {
    const onBack = () => {
      if (!TAB_ROUTES.includes(pathname)) return false; // a modal or pushed screen: let it pop
      if (pathname !== '/home') {
        router.navigate('/home');
        return true;
      }
      const now = Date.now();
      if (now - lastBack.current < CONFIRM_WINDOW_MS) return false; // exit the app
      lastBack.current = now;
      if (Platform.OS === 'android') ToastAndroid.show(exitPrompt, ToastAndroid.SHORT);
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => sub.remove();
  }, [pathname, router, exitPrompt]);
}
