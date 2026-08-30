// One header grammar for the whole app. Tab screens get the avatar/title/bell
// row; pushed screens get back/title/action. Both sit flat on the page ground —
// no gradient, no rounded header block, no hamburger.

import { Bell, ChevronLeft, User } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme/useTheme';
import { Badge } from './Badge';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

interface TabHeaderProps {
  title: string;
  /** First letter of the signed-in account; a person glyph for guests. */
  avatarInitial?: string;
  onAvatarPress: () => void;
  avatarLabel: string;
  alertCount: number;
  onBellPress: () => void;
  bellLabel: string;
  /** Small line above the title (a greeting, a date). */
  eyebrow?: string;
}

export function ScreenHeader({
  title,
  avatarInitial,
  onAvatarPress,
  avatarLabel,
  alertCount,
  onBellPress,
  bellLabel,
  eyebrow,
}: TabHeaderProps) {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const c = t.colors;

  const round = {
    width: 38,
    height: 38,
    borderRadius: t.radius.pill,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  } as const;

  return (
    <View style={{ paddingTop: insets.top + t.spacing.md, paddingHorizontal: t.spacing.gutter, gap: t.spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <PressableScale onPress={onAvatarPress} accessibilityLabel={avatarLabel} hitSlop={8} style={round}>
          {avatarInitial ? (
            <Text variant="label" tone="primary">
              {avatarInitial}
            </Text>
          ) : (
            <User size={20} color={c.textMuted} />
          )}
        </PressableScale>

        <PressableScale onPress={onBellPress} accessibilityLabel={bellLabel} hitSlop={8} style={round}>
          <Bell size={19} color={c.textMuted} />
          <Badge count={alertCount} />
        </PressableScale>
      </View>

      <View style={{ gap: 2 }}>
        {eyebrow ? (
          <Text variant="caption" tone="muted">
            {eyebrow}
          </Text>
        ) : null}
        <Text variant="title" numberOfLines={2}>
          {title}
        </Text>
      </View>
    </View>
  );
}

interface StackHeaderProps {
  title: string;
  onBack: () => void;
  backLabel: string;
  trailing?: ReactNode;
}

export function StackHeader({ title, onBack, backLabel, trailing }: StackHeaderProps) {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const c = t.colors;

  return (
    <View
      style={{
        paddingTop: insets.top + t.spacing.sm,
        paddingHorizontal: t.spacing.md,
        paddingBottom: t.spacing.sm,
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.spacing.sm,
      }}
    >
      <PressableScale
        onPress={onBack}
        accessibilityLabel={backLabel}
        style={{ width: 40, height: 40, borderRadius: t.radius.pill, alignItems: 'center', justifyContent: 'center' }}
      >
        <ChevronLeft size={24} color={c.text} />
      </PressableScale>
      <Text variant="heading" numberOfLines={1} style={{ flex: 1 }}>
        {title}
      </Text>
      {trailing}
    </View>
  );
}
