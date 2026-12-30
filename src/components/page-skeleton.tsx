import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, shadows, sizes, spacing } from "@/theme";
import { Skeleton } from "./skeleton";
import { TAB_BAR_SPACE } from "./tab-bar";

export type PageVariant = "home" | "subjects" | "list" | "cards" | "detail" | "review" | "setup" | "profile" | "progress" | "badges" | "form" | "quiz";

/** Same size and shape as Hero, so nothing jumps when the page arrives. */
function HeroSkeleton({ back }: { back: boolean }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const mascot = Math.round(Math.min(184, width * 0.46));
  return (
    <View style={[styles.hero, { minHeight: sizes.hero + insets.top, paddingTop: insets.top }]}>
      <View style={styles.heroText}>
        {back ? <Skeleton height={16} width={88} round={8} style={{ marginBottom: spacing.md }} /> : null}
        <Skeleton height={12} width={96} round={6} />
        <Skeleton height={24} width="96%" round={8} />
        <Skeleton height={24} width="70%" round={8} />
        <Skeleton height={12} width="84%" round={6} style={{ marginTop: spacing.xs }} />
      </View>
      <View style={[styles.heroArt, { width: mascot }]}>
        <Skeleton height={mascot * 0.82} width="78%" round={0} style={styles.figure} />
      </View>
    </View>
  );
}

const Box = ({ children }: { children: React.ReactNode }) => <View style={styles.card}>{children}</View>;

const Heading = ({ width = 160 }: { width?: number }) => <Skeleton height={20} width={width} round={8} />;

const Button = () => <Skeleton height={sizes.control} round={radius.control} />;

const Rows = ({ count, height = 80 }: { count: number; height?: number }) => (
  <>{Array.from({ length: count }, (_, index) => <Skeleton key={index} height={height} />)}</>
);

const Columns = ({ count, height }: { count: number; height: number }) => (
  <View style={styles.row}>{Array.from({ length: count }, (_, index) => <View key={index} style={styles.grow}><Skeleton height={height} /></View>)}</View>
);

const Tabs = () => <Skeleton height={sizes.touch} round={radius.pill} />;

const Toolbar = ({ buttons = 1 }: { buttons?: number }) => (
  <View style={styles.row}>
    <View style={styles.grow}><Skeleton height={sizes.control} round={radius.pill} /></View>
    {Array.from({ length: buttons }, (_, index) => <Skeleton key={index} height={sizes.control} width={sizes.control} round={radius.pill} />)}
  </View>
);

/** Cards of a list, spaced like the real ones. */
const List = ({ count, height, gap = spacing.md }: { count: number; height: number; gap?: number }) => (
  <View style={{ gap }}><Rows count={count} height={height} /></View>
);

/** One layout per page, following the real content. */
function Content({ variant }: { variant: PageVariant }) {
  switch (variant) {
    case "home":
      return (
        <>
          <Box><Heading /><Skeleton height={48} width={96} /><Button /><Button /></Box>
          <Columns count={2} height={60} />
          <Box><Heading /><Columns count={3} height={48} /><Skeleton height={150} /></Box>
        </>
      );
    case "subjects":
      return <><Tabs /><Toolbar /><List count={3} height={188} gap={spacing.lg} /></>;
    case "list":
      return <><Toolbar /><List count={5} height={92} /></>;
    case "cards":
      return <><Toolbar buttons={3} /><List count={3} height={190} /></>;
    case "detail":
      return <><Tabs /><Toolbar /><List count={4} height={94} gap={spacing.md + 9} /></>;
    case "review":
      return <><Box><Skeleton height={12} width={110} round={6} /><Heading width={220} /><Button /><Button /></Box><Heading width={200} /><Tabs /><Rows count={2} /></>;
    case "setup":
      return <><Heading /><Rows count={2} /><Heading /><Rows count={3} /></>;
    case "profile":
      return <><Columns count={2} height={60} /><Box><Heading width={200} /><Button /><Skeleton height={36} width="70%" /><Button /></Box><Rows count={3} height={60} /></>;
    case "progress":
      return <><Box><Heading /><Skeleton height={40} width={90} /><Skeleton height={8} round={radius.pill} /><Columns count={2} height={48} /></Box><Box><Heading /><Tabs /><Columns count={2} height={48} /></Box></>;
    case "badges":
      return (
        <>
          <Box><Heading width={200} /><Skeleton height={8} round={radius.pill} /><Columns count={4} height={40} /></Box>
          <Tabs />
          <Columns count={2} height={170} />
          <Columns count={2} height={170} />
        </>
      );
    case "form":
      return <><Box><Heading /><Button /><Button /><Button /></Box><Button /></>;
    case "quiz":
      return <><Skeleton height={8} round={radius.pill} /><Skeleton height={28} width="90%" round={8} /><Skeleton height={28} width="60%" round={8} /><Rows count={4} height={64} /></>;
  }
}

const TAB_PAGES: PageVariant[] = ["home", "subjects", "list", "cards", "detail", "review", "profile"];

/** The whole page, header included, while its first reply is on the way. */
export function PageSkeleton({ variant, back = false }: { variant: PageVariant; back?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: TAB_PAGES.includes(variant) ? TAB_BAR_SPACE : insets.bottom + spacing.xl }} accessibilityLabel="Loading page">
      {variant === "quiz" ? null : <HeroSkeleton back={back} />}
      <View style={[styles.content, variant === "quiz" && { paddingTop: insets.top + spacing.xl }]}>
        <Content variant={variant} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  hero: { flexDirection: "row", gap: spacing.sm, paddingLeft: spacing.xl, backgroundColor: colors.secondarySurface, borderBottomLeftRadius: radius.sheet, borderBottomRightRadius: radius.sheet, overflow: "hidden" },
  heroText: { flex: 1, justifyContent: "center", gap: spacing.sm, paddingVertical: spacing.lg },
  heroArt: { alignItems: "center", justifyContent: "flex-end" },
  figure: { borderTopLeftRadius: 999, borderTopRightRadius: 999 },
  content: { padding: spacing.xl, gap: spacing.lg },
  card: { backgroundColor: colors.surface, borderRadius: radius.card, padding: 20, gap: spacing.md, ...shadows.card },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  grow: { flex: 1 },
});
