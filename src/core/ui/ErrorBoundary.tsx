import { Component, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { useTheme } from '../theme/useTheme';
import { Button } from './Button';
import { FloraMascot } from './FloraMascot';

function ErrorFallback({ onRetry }: { onRetry: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
      <FloraMascot size={96} expression="sleepy" />
      <Text style={{ color: t.colors.text, fontFamily: 'Inter_700Bold', fontSize: 20, textAlign: 'center' }}>{tr('errors.title')}</Text>
      <Text style={{ color: t.colors.textMuted, fontFamily: 'Inter_400Regular', fontSize: 15, textAlign: 'center', lineHeight: 22, maxWidth: 300 }}>
        {tr('errors.body')}
      </Text>
      <Button title={tr('errors.retry')} onPress={onRetry} />
    </View>
  );
}

interface Props {
  children: ReactNode;
}
interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    // Sentry hook lands here later.
    console.error('[ErrorBoundary]', error);
  }

  render() {
    if (this.state.error) {
      return <ErrorFallback onRetry={() => this.setState({ error: null })} />;
    }
    return this.props.children;
  }
}
