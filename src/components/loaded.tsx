import { type ReactNode } from "react";
import Animated from "react-native-reanimated";
import type { ApiError } from "@/lib/api";
import { listFadeIn } from "@/motion";
import { spacing } from "@/theme";
import { ErrorState, OfflineState, Skeleton } from "./states";
import { Notice } from "./ui";

type Resource = { data?: unknown; error?: ApiError; reload: () => void };

/** Loading, offline and error states for a screen, then its content. */
export function Loaded({ resources, children }: { resources: Resource[]; children: () => ReactNode }) {
  const failed = resources.find((resource) => resource.error);
  const retry = () => resources.forEach((resource) => resource.reload());
  if (resources.some((resource) => resource.data === undefined)) {
    if (!failed?.error) return <><Skeleton height={52} /><Skeleton height={120} /><Skeleton height={120} /></>;
    return failed.error.status === 0 ? <OfflineState onRetry={retry} /> : <ErrorState message={failed.error.message} onRetry={retry} />;
  }
  return (
    <Animated.View entering={listFadeIn} style={{ gap: spacing.lg }}>
      {failed?.error ? <Notice tone="error">{`Couldn't refresh. ${failed.error.message}`}</Notice> : null}
      {children()}
    </Animated.View>
  );
}
