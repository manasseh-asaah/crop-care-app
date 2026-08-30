// Every tab wears the same header, so Settings and the alert count are one tap
// away from wherever the farmer happens to be standing.

import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useAppStore } from '@/core/store/appStore';
import { ScreenHeader } from '@/core/ui';
import { unreadCount, useFarmAlerts } from '@/features/alerts/useFarmAlerts';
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
  const seenAlertIds = useAppStore((s) => s.seenAlertIds);
  const name = displayName(session.email);

  return (
    <ScreenHeader
      title={title}
      eyebrow={eyebrow}
      avatarInitial={name?.charAt(0)}
      onAvatarPress={() => router.push('/settings')}
      avatarLabel={tx('a11y.openSettings')}
      alertCount={unreadCount(alerts.data, seenAlertIds)}
      onBellPress={() => router.push('/alerts')}
      bellLabel={tx('a11y.notifications')}
    />
  );
}
