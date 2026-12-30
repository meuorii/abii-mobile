import { router, type Href } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSession } from "@/auth/session";
import { Rise } from "@/components/entrance";
import { AnimatedFormScreen } from "@/components/form-screen";
import { Hero } from "@/components/hero";
import { Icon } from "@/components/icon";
import { PressableScale } from "@/components/pressable-scale";
import { Skeleton } from "@/components/skeleton";
import { EmptyState, ErrorState, OfflineState } from "@/components/states";
import { Button, Notice } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { FILTERS, pagePath, readPage, relativeTime, targetRoute, TYPES, type Filter, type Notification, type Page } from "@/notifications/logic";
import { colors, radius, shadows, sizes, spacing, type } from "@/theme";

const asApiError = (error: unknown) => (error instanceof ApiError ? error : new ApiError(error instanceof Error ? error.message : "Something went wrong.", -1));

export default function NotificationsScreen() {
  const { request } = useSession();
  const [filter, setFilter] = useState<Filter>("all");
  const [list, setList] = useState<Page & { filter: Filter; loadedAt: number }>();
  const [error, setError] = useState<ApiError>();
  const [refreshing, setRefreshing] = useState(false);
  const [more, setMore] = useState(false);
  const [marking, setMarking] = useState(false);
  const turn = useRef(0);
  const opening = useRef(false);

  const read = useCallback(async (next: Filter, cursor?: string) => {
    const mine = ++turn.current;
    try {
      const page = readPage(await request(pagePath(next, cursor)));
      if (mine !== turn.current) return;
      setList((old) => ({
        ...page,
        filter: next,
        loadedAt: Date.now(),
        notifications: cursor && old?.filter === next ? [...old.notifications, ...page.notifications.filter((item) => !old.notifications.some((known) => known.id === item.id))] : page.notifications,
      }));
      setError(undefined);
    } catch (cause) {
      if (mine === turn.current) setError(asApiError(cause));
    }
  }, [request]);

  useEffect(() => {
    // State is only set after the reply arrives.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void read(filter);
  }, [filter, read]);

  const shown = list?.filter === filter ? list : undefined;
  const markLocally = (match: (item: Notification) => boolean) =>
    setList((old) => old && {
      ...old,
      notifications: old.notifications.flatMap((item) => {
        if (!match(item)) return [item];
        return old.filter === "unread" ? [] : [{ ...item, readAt: item.readAt ?? new Date().toISOString() }];
      }),
    });

  async function open(item: Notification) {
    if (opening.current) return;
    opening.current = true;
    if (!item.readAt) {
      try {
        await request(`/api/notifications/${item.id}`, { method: "PATCH", timeout: 5000 });
        markLocally((other) => other.id === item.id);
      } catch {
        // Still opens; the item stays unread.
      }
    }
    opening.current = false;
    const route = targetRoute(item.target);
    if (!route) return;
    if (route.tab) router.dismissTo(route.href as Href);
    else router.push(route.href as Href);
  }

  async function markAll() {
    setMarking(true);
    try {
      await request("/api/notifications/read-all", { method: "PATCH" });
      markLocally(() => true);
      setError(undefined);
    } catch (cause) {
      setError(asApiError(cause));
    } finally {
      setMarking(false);
    }
  }

  async function refresh() {
    setRefreshing(true);
    await read(filter);
    setRefreshing(false);
  }

  async function loadMore() {
    if (!shown?.nextCursor) return;
    setMore(true);
    await read(filter, shown.nextCursor);
    setMore(false);
  }

  const empty = FILTERS.find((option) => option.id === filter)!.empty;

  return (
    <AnimatedFormScreen
      hero={<Hero eyebrow="Stay on track" title="Your notifications." description="Reminders, achievements and updates." back={{ label: "Home", onPress: () => router.back() }}
        action={<PressableScale style={styles.gear} accessibilityRole="button" accessibilityLabel="Notification settings" onPress={() => router.push("/notification-settings")}><Icon name="sliders" size={22} /></PressableScale>} />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} colors={[colors.primary]} />}
    >
      <Rise>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {FILTERS.map((option) => {
            const active = option.id === filter;
            return (
              <PressableScale key={option.id} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => { setError(undefined); setFilter(option.id); }} style={[styles.chip, active && styles.chipOn]}>
                <Text style={[type.label, active && { color: colors.primaryForeground }]}>{option.label}</Text>
              </PressableScale>
            );
          })}
        </ScrollView>
      </Rise>

      {shown?.notifications.some((item) => !item.readAt) ? (
        <Rise><Button label="Mark all as read" variant="ghost" busy={marking} onPress={() => void markAll()} /></Rise>
      ) : null}

      {error && shown ? <Notice tone="error">{error.message}</Notice> : null}

      {!shown ? (
        error ? (
          error.status === 0 ? <OfflineState onRetry={() => void read(filter)} /> : <ErrorState message={error.message} onRetry={() => void read(filter)} />
        ) : (
          <View style={styles.list}>{[0, 1, 2, 3].map((row) => <Skeleton key={row} height={104} />)}</View>
        )
      ) : (
        <View style={styles.list}>
          {shown.notifications.map((item) => (
            <Rise key={item.id}><Row item={item} now={shown.loadedAt} onPress={() => void open(item)} /></Rise>
          ))}
          {shown.notifications.length === 0 && !shown.hasMore ? <Rise><EmptyState title={empty[0]} message={empty[1]} /></Rise> : null}
          {shown.hasMore ? <Button label="Load more" variant="outline" busy={more} onPress={() => void loadMore()} /> : null}
        </View>
      )}
    </AnimatedFormScreen>
  );
}

function Row({ item, now, onPress }: { item: Notification; now: number; onPress: () => void }) {
  const unread = !item.readAt;
  const look = TYPES[item.type];
  const time = relativeTime(item.createdAt, now);
  return (
    <PressableScale
      style={[styles.row, unread && styles.unread]}
      disabled={!unread && !targetRoute(item.target)}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${unread ? "Unread. " : ""}${item.title}. ${item.message}. ${time}`}
    >
      <View style={styles.icon}><Icon name={look.icon} size={20} color={colors.primaryActive} /></View>
      <View style={styles.text}>
        <Text style={[type.label, !unread && styles.readTitle]}>{item.title}</Text>
        <Text style={type.muted}>{item.message}</Text>
        <Text style={type.helper}>{`${look.category} · ${time}`}</Text>
      </View>
      {unread ? <View style={styles.tag}><Text style={[type.helper, { color: colors.onBlush }]}>New</Text></View> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  gear: { width: sizes.touch, height: sizes.touch, borderRadius: radius.pill, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", ...shadows.card },
  filters: { gap: spacing.sm },
  chip: { minHeight: sizes.touch, justifyContent: "center", paddingHorizontal: spacing.lg, borderRadius: radius.pill, backgroundColor: colors.secondarySurface },
  chipOn: { backgroundColor: colors.primary },
  list: { gap: spacing.md },
  row: { flexDirection: "row", gap: spacing.md, padding: spacing.lg, borderRadius: radius.select, borderWidth: 2, borderColor: "transparent", backgroundColor: colors.surface, ...shadows.card },
  unread: { borderColor: colors.secondarySurface },
  icon: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.secondarySurface, alignItems: "center", justifyContent: "center" },
  text: { flex: 1, gap: 2 },
  readTitle: { fontFamily: type.body.fontFamily },
  tag: { alignSelf: "flex-start", paddingHorizontal: spacing.sm, borderRadius: radius.pill, backgroundColor: colors.secondarySurface },
});
