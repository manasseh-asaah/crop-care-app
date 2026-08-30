// Pull-to-refresh plumbing. Weather and risk alerts are the only things in this
// app that go stale on their own, and a farmer who has just walked outside has
// no other way to ask for them again.

import { useCallback, useState } from 'react';

export function useRefresh(refresh: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } catch {
      // A failed refresh leaves the last good data on screen; the farmer is
      // very often offline, and an error toast here would be noise.
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  return { refreshing, onRefresh };
}
