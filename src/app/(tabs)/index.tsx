import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useSession } from "@/auth/session";
import { ActiveSessions, type ActiveSession } from "@/components/active-sessions";
import { Card } from "@/components/card";
import { Hero } from "@/components/hero";
import { LinkRow } from "@/components/link-row";
import { NotificationBell } from "@/components/notification-bell";
import { isPending, Loaded } from "@/components/loaded";
import { PageSkeleton } from "@/components/page-skeleton";
import { StudyCalendar } from "@/components/study-calendar";
import { TabScreen } from "@/components/tab-screen";
import { Button } from "@/components/ui";
import { greeting, todayReview } from "@/home/logic";
import { useResource } from "@/subjects/data";
import { spacing, type } from "@/theme";

type Home = { review: { totalCards: number; dueCount: number; categories: { new: number; scheduled: number; practice: number; unclassified: number } } };

export default function HomeTab() {
  const { state } = useSession();
  const name = state.status === "signedIn" ? state.user.name.split(" ")[0] : "";
  const home = useResource<Home>("/api/mobile/home");
  const active = useResource<{ sessions: ActiveSession[] }>("/api/quiz/active");
  // Read here too, so the whole page arrives together. The calendar shares the reply.
  const calendar = useResource("/api/dashboard/study-calendar");
  const hello = greeting(new Date().getHours());

  if (isPending([home, active, calendar])) return <PageSkeleton variant="home" />;

  return (
    <TabScreen hero={<Hero eyebrow={name ? `${hello}, ${name}!` : `${hello}!`} title="What should you study today?" description="Review the cards due today." mood="hero-dashboard" action={<NotificationBell />} />}>
      <Loaded resources={[home, active]}>
        {() => {
          const review = home.data!.review;
          const today = todayReview(review);
          const sessions = active.data!.sessions;
          return (
            <>
              <Card>
                <Text style={type.section}>Today’s Review</Text>
                <View style={styles.count}>
                  <Text style={styles.number}>{review.dueCount}</Text>
                  <Text style={type.muted}>{today.unit}</Text>
                </View>
                {today.state === "due" ? (
                  <>
                    <Button label="Start Due Review" onPress={() => router.push({ pathname: "/review-setup", params: { filter: "due" } })} />
                    <Button label="Custom Review" variant="ghost" onPress={() => router.push("/review-setup")} />
                  </>
                ) : today.state === "caught-up" ? (
                  <>
                    <Text style={type.muted}>You’re all caught up.</Text>
                    <Button label="Custom Review" onPress={() => router.push("/review-setup")} />
                  </>
                ) : (
                  <>
                    <Text style={type.muted}>Add flashcards to start your first review.</Text>
                    <Button label="Add Study Materials" onPress={() => router.navigate("/subjects")} />
                  </>
                )}
              </Card>

              {today.state === "due" ? (
                <View style={styles.section}>
                  <Text style={type.section}>Review Breakdown</Text>
                  <Card>
                    <View style={styles.row}>
                      {([["New cards", review.categories.new], ["Scheduled", review.categories.scheduled], ["Practice", review.categories.practice]] as const).map(([label, value]) => (
                        <View key={label} style={styles.stat}><Text style={type.helper}>{label}</Text><Text style={type.heading}>{value}</Text></View>
                      ))}
                    </View>
                    {review.categories.unclassified > 0 ? <Text style={type.helper}>{`${review.categories.unclassified} unclassified due ${review.categories.unclassified === 1 ? "card" : "cards"}`}</Text> : null}
                  </Card>
                </View>
              ) : null}

              {sessions.length ? (
                <View style={styles.section}>
                  <Text style={type.section}>Unfinished Sessions</Text>
                  <ActiveSessions sessions={sessions} onChanged={active.reload} />
                </View>
              ) : null}
            </>
          );
        }}
      </Loaded>
      <View style={styles.row}>
        <View style={styles.stat}><LinkRow icon="chart" title="Progress" onPress={() => router.push("/progress")} /></View>
        <View style={styles.stat}><LinkRow icon="award" title="Badges" onPress={() => router.push("/badges")} /></View>
      </View>
      <StudyCalendar />
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  count: { flexDirection: "row", alignItems: "baseline", gap: spacing.sm },
  number: { ...type.display, fontSize: 48, lineHeight: 54 },
  row: { flexDirection: "row", gap: spacing.md },
  stat: { flex: 1, gap: spacing.xs },
});
