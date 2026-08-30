// Every tab wears the same header, so Settings and the alert count are one tap
// away from wherever the farmer happens to be standing.

import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ScreenHeader } from '@/core/ui';
import { unhandledCount, useFarmAlerts } from '@/features/alerts/useFarmAlerts';
import { useAuth } from '@/features/auth/AuthProvider';
import { displayName } from '@/features/auth/displayName';

interface Props {
  title: string;
  eyebrow?: string;
}

export function TabScreenHeader({ title, eyebrow }: Props) {
  const router = useRouter();
  const { t: tx } = useTranslation();
  const { session } = useAuth();
  const alerts = useFarmAlerts();
  const name = displayName(session.email);

  return (
    <ScreenHeader
      title={title}
      eyebrow={eyebrow}
      avatarInitial={name?.charAt(0)}
      onAvatarPress={() => router.push('/settings')}
      avatarLabel={tx('a11y.openSettings')}
      alertCount={unhandledCount(alerts.data)}
      onBellPress={() => router.push('/alerts')}
      bellLabel={tx('a11y.notifications')}
    />
  );
}
