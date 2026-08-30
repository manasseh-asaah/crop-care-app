import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { crash } from '../../lib/crash';
import { useTheme } from '../theme/useTheme';
import { EmptyState } from './EmptyState';

function ErrorFallback({ onRetry }: { onRetry: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: t.colors.bg,
        justifyContent: 'center',
        paddingHorizontal: t.spacing.xxl,
      }}
    >
      <EmptyState
        title={tr('errors.title')}
        body={tr('errors.body')}
        expression="sleepy"
        actionLabel={tr('errors.retry')}
        onAction={onRetry}
      />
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

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    crash.captureException(error, { componentStack: errorInfo.componentStack });
  }

  render() {
    if (this.state.error) {
      return <ErrorFallback onRetry={() => this.setState({ error: null })} />;
    }
    return this.props.children;
  }
}
