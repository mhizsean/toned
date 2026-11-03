import {
  createElement,
  useCallback,
  useMemo,
  useState,
  type ReactElement,
} from "react";
import { RefreshControl, type RefreshControlProps } from "react-native";
import { useTheme } from "../context/ThemeContext";

type PullToRefreshResult = {
  refreshing: boolean;
  refreshControl: ReactElement<RefreshControlProps>;
  onRefresh: () => Promise<void>;
};

/**
 * Shared pull-to-refresh control for scrollable screens.
 * Not used on Settings or an in-progress session sheet.
 */
export function usePullToRefresh(
  onRefresh: () => void | Promise<void>,
): PullToRefreshResult {
  const { colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  const refreshControl = useMemo(
    () =>
      createElement(RefreshControl, {
        refreshing,
        onRefresh: () => {
          void handleRefresh();
        },
        tintColor: colors.amber,
        colors: [colors.amber],
        progressBackgroundColor: colors.surface,
      }),
    [refreshing, handleRefresh, colors.amber, colors.surface],
  );

  return { refreshing, refreshControl, onRefresh: handleRefresh };
}
