import { Children, Fragment, isValidElement, type ReactNode } from "react";
import { View } from "react-native";
import Animated from "react-native-reanimated";
import type { ApiError } from "@/lib/api";
import { listFadeIn } from "@/motion";
import { spacing } from "@/theme";
import { Rise, useInEntrance } from "./entrance";
import { Skeleton } from "./skeleton";
import { ErrorState, OfflineState } from "./states";
import { Notice } from "./ui";

type Resource = { data?: unknown; error?: ApiError; reload: () => void };

/** True until every first reply is in, unless one failed: then the page shows the error. */
export const isPending = (resources: Resource[]) => resources.some((resource) => resource.data === undefined) && !resources.some((resource) => resource.error);

/** Loading, offline and error states for a screen, then its content. */
export function Loaded({ resources, children, ownBlocks = false }: { resources: Resource[]; children: () => ReactNode; ownBlocks?: boolean }) {
  const staggered = useInEntrance();
  const failed = resources.find((resource) => resource.error);
  const retry = () => resources.forEach((resource) => resource.reload());
  if (resources.some((resource) => resource.data === undefined)) {
    if (!failed?.error) return <><Skeleton height={52} /><Skeleton height={120} /><Skeleton height={120} /></>;
    return failed.error.status === 0 ? <OfflineState onRetry={retry} /> : <ErrorState message={failed.error.message} onRetry={retry} />;
  }
  const notice = failed?.error ? <Notice tone="error">{`Couldn't refresh. ${failed.error.message}`}</Notice> : null;
  // The screen wraps its own blocks in `Rise`.
  if (ownBlocks) return <View style={{ gap: spacing.lg }}>{notice}{children()}</View>;
  if (staggered) {
    const content = children();
    const blocks = isValidElement<{ children?: ReactNode }>(content) && content.type === Fragment ? content.props.children : content;
    return (
      <View style={{ gap: spacing.lg }}>
        {notice}
        {Children.toArray(blocks).map((block, index) => <Rise key={isValidElement(block) ? block.key : index}>{block}</Rise>)}
      </View>
    );
  }
  return (
    <Animated.View entering={listFadeIn} style={{ gap: spacing.lg }}>
      {notice}
      {children()}
    </Animated.View>
  );
}
