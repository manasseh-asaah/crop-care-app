// A row that slides aside to reveal one destructive action.
//
// Deleting used to mean opening a scan first. History is the one screen with
// enough rows to want tidying, and the gesture is the one every list on the
// phone already uses.

import { Trash2 } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useRef } from 'react';
import { View } from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';

import { useTheme } from '../theme/useTheme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

const ACTION_WIDTH = 92;

interface Props {
  children: ReactNode;
  onDelete: () => void;
  /** Shown on the revealed button, and spoken by a screen reader. */
  label: string;
}

export function SwipeToDelete({ children, onDelete, label }: Props) {
  const t = useTheme();
  const ref = useRef<SwipeableMethods>(null);

  return (
    <ReanimatedSwipeable
      ref={ref}
      friction={2}
      rightThreshold={ACTION_WIDTH / 2}
      overshootRight={false}
      renderRightActions={() => (
        <PressableScale
          onPress={() => {
            // Close first: if the farmer cancels the confirmation, the row
            // should not be left hanging open.
            ref.current?.close();
            onDelete();
          }}
          haptic="medium"
          accessibilityLabel={label}
          style={{
            width: ACTION_WIDTH,
            backgroundColor: t.colors.dangerBg,
            alignItems: 'center',
            justifyContent: 'center',
            gap: t.spacing.xs,
          }}
        >
          <Trash2 size={20} color={t.colors.dangerFg} />
          <Text variant="caption" color={t.colors.dangerFg}>
            {label}
          </Text>
        </PressableScale>
      )}
    >
      <View>{children}</View>
    </ReanimatedSwipeable>
  );
}
