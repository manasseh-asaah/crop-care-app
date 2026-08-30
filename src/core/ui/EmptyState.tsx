import { View } from 'react-native';

import { useTheme } from '../theme/useTheme';
import { Button } from './Button';
import { FloraMascot } from './FloraMascot';
import { Text } from './Text';

interface Props {
  body: string;
  title?: string;
  expression?: 'happy' | 'excited' | 'thinking' | 'sleepy';
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ body, title, expression = 'sleepy', actionLabel, onAction }: Props) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: t.spacing.xxl, gap: t.spacing.md }}>
      <FloraMascot size={96} expression={expression} animate />
      {title ? (
        <Text variant="heading" center>
          {title}
        </Text>
      ) : null}
      <Text variant="body" tone="muted" center style={{ maxWidth: 280 }}>
        {body}
      </Text>
      {actionLabel && onAction ? (
        <View style={{ marginTop: t.spacing.sm, alignSelf: 'stretch', paddingHorizontal: t.spacing.xxl }}>
          <Button title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}
