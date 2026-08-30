import { forwardRef } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Text } from './Text';

interface Props extends Omit<TextInputProps, 'style' | 'placeholderTextColor'> {
  /** Field label shown above the input. Doubles as the accessibility label. */
  label?: string;
  placeholder?: string;
  /** Grows the box for a note or a comment. */
  multiline?: boolean;
}

export const TextField = forwardRef<TextInput, Props>(function TextField(
  { label, placeholder, multiline, ...rest },
  ref,
) {
  const t = useTheme();
  const c = t.colors;

  return (
    <View style={{ gap: t.spacing.sm }}>
      {label ? (
        <Text variant="label" tone="muted">
          {label}
        </Text>
      ) : null}
      <TextInput
        ref={ref}
        {...rest}
        multiline={multiline}
        placeholder={placeholder}
        placeholderTextColor={c.textFaint}
        accessibilityLabel={rest.accessibilityLabel ?? label ?? placeholder}
        style={{
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: t.radius.control,
          paddingHorizontal: t.spacing.md,
          height: multiline ? 88 : t.hit.primary,
          paddingTop: multiline ? t.spacing.md : 0,
          textAlignVertical: multiline ? 'top' : 'center',
          color: c.text,
          ...typography.body,
        }}
      />
    </View>
  );
});
