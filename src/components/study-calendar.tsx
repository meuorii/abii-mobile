import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { CELL_GAP, fitCalendar, heatLevel, monthName, shiftMonth } from "@/home/logic";
import { duration } from "@/motion";
import { useResource } from "@/subjects/data";
import { colors, radius, shadows, spacing, type } from "@/theme";
import { Card } from "./card";
import { Icon } from "./icon";
import { Loaded } from "./loaded";
import { PressableScale } from "./pressable-scale";
import { ListSheet } from "./sheets";

type Data = { month: string; start: string; end: string; today: string; earliestMonth: string; counts: Record<string, number>; metrics: { studyDays: number; longestStreak: number; currentStreak: number } };

const HEAT = ["#FFF9FC", "#FFE8EF", "#FBC9D9", "#F9A2BD", "#F8769C"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LABELS = 32;
const TIP = 208;
const enter = FadeIn.duration(duration.selection).reduceMotion(ReduceMotion.System);

const longDate = (date: string) => monthName(date.slice(0, 7)).replace(" ", ` ${Number(date.slice(8))}, `);
const sessions = (count: number) => `Completed study ${count === 1 ? "session" : "sessions"}`;

/** Counts, streaks and the study timezone all come from the server. */
export function StudyCalendar() {
  const [month, setMonth] = useState<string>();
  const calendar = useResource<Data>(`/api/dashboard/study-calendar${month ? `?month=${month}` : ""}`);

  return (
    <Loaded resources={[calendar]}>
      {() => <Heatmap key={calendar.data!.month} data={calendar.data!} onMonth={setMonth} />}
    </Loaded>
  );
}

/** Keyed by month, so the tooltip and picker reset when the month changes. */
function Heatmap({ data, onMonth }: { data: Data; onMonth: (month: string) => void }) {
  const [picked, setPicked] = useState<string>();
  const [choosing, setChoosing] = useState(false);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [plotTop, setPlotTop] = useState(0);

  const latest = data.today.slice(0, 7);
  const first = data.month <= data.earliestMonth;
  const last = data.month >= latest;
  const months: string[] = [];
  for (let month = latest; month >= data.earliestMonth; month = shiftMonth(month, -1)) months.push(month);

  const grid = box.width ? fitCalendar(data, box.width - LABELS) : undefined;
  const chosen = grid?.days.find((day) => day.date === picked);
  const count = chosen ? (data.counts[chosen.date] ?? 0) : 0;
  // The tooltip sits above the chosen box and stays inside the card.
  const center = chosen && grid ? LABELS + chosen.week * grid.pitch + grid.cell / 2 : 0;
  const tipLeft = Math.max(0, Math.min(center - TIP / 2, box.width - TIP));

  return (
    <Card>
      <View style={styles.header}>
        <Text style={[type.section, styles.grow]} accessibilityRole="header">Study Calendar</Text>
        <PressableScale accessibilityRole="button" accessibilityLabel="Previous month" accessibilityState={{ disabled: first }} disabled={first} onPress={() => onMonth(shiftMonth(data.month, -1))} style={[styles.arrow, first && styles.off]}>
          <Icon name="back" size={18} />
        </PressableScale>
        <PressableScale accessibilityRole="button" accessibilityLabel={`${monthName(data.month)}. Choose month`} onPress={() => setChoosing(true)} style={styles.month}>
          <Text style={type.label}>{`${monthName(data.month).slice(0, 3)} ${data.month.slice(0, 4)}`}</Text>
        </PressableScale>
        <PressableScale accessibilityRole="button" accessibilityLabel="Next month" accessibilityState={{ disabled: last }} disabled={last} onPress={() => onMonth(shiftMonth(data.month, 1))} style={[styles.arrow, last && styles.off]}>
          <Icon name="chevron" size={18} />
        </PressableScale>
      </View>

      <View onLayout={(event) => setBox(event.nativeEvent.layout)}>
        <View style={styles.metrics}>
          {([["Study Days", data.metrics.studyDays], ["Longest Streak", data.metrics.longestStreak], ["Current Streak", data.metrics.currentStreak]] as const).map(([label, value]) => (
            <View key={label} style={styles.metric}>
              <Text style={type.helper}>{label}</Text>
              <Text style={type.heading}>{value}<Text style={type.helper}>{value === 1 ? " day" : " days"}</Text></Text>
            </View>
          ))}
        </View>
        <Text style={[type.helper, styles.allTime]}>All time</Text>

        <View style={styles.plot} onLayout={(event) => setPlotTop(event.nativeEvent.layout.y)}>
          {grid ? (
            <>
              <View style={styles.weekdays}>
                {WEEKDAYS.map((day) => <Text key={day} style={[styles.axis, { height: grid.cell, lineHeight: grid.cell, marginBottom: CELL_GAP }]}>{day}</Text>)}
              </View>
              <View style={{ width: grid.weeks * grid.pitch - CELL_GAP, height: 7 * grid.pitch - CELL_GAP + 18 }}>
                {grid.days.map((day) => (
                  <PressableScale key={day.date} hitSlop={CELL_GAP / 2} onPress={() => setPicked(day.date === picked ? undefined : day.date)}
                    accessibilityRole="button" accessibilityLabel={`${longDate(day.date)}: ${data.counts[day.date] ?? 0} ${sessions(data.counts[day.date] ?? 0).toLowerCase()}`}
                    style={{ position: "absolute", left: day.week * grid.pitch, top: day.weekday * grid.pitch, width: grid.cell, height: grid.cell }}>
                    <View style={[styles.cell, { backgroundColor: HEAT[heatLevel(data.counts[day.date] ?? 0)] }, day.date === picked && styles.picked]} />
                  </PressableScale>
                ))}
                {grid.days.filter((day) => day.date.endsWith("-01")).map((day) => (
                  <Text key={day.date} style={[styles.axis, styles.monthLabel, { left: Math.min(day.week * grid.pitch, grid.weeks * grid.pitch - CELL_GAP - 24), top: 7 * grid.pitch }]}>
                    {monthName(day.date.slice(0, 7)).slice(0, 3)}
                  </Text>
                ))}
              </View>
            </>
          ) : null}
        </View>

        <View style={styles.legend} accessibilityLabel="Study intensity from less to more: 0, 1, 2, 3 to 4, and 5 or more sessions">
          <Text style={type.helper}>Less</Text>
          {HEAT.map((color) => <View key={color} style={[styles.swatch, { backgroundColor: color }]} />)}
          <Text style={type.helper}>More</Text>
        </View>

        {chosen && grid ? (
          <Animated.View key={chosen.date} entering={enter} style={[styles.tip, { left: tipLeft, bottom: box.height - plotTop - spacing.lg - chosen.weekday * grid.pitch + 8 }]} accessibilityLiveRegion="polite">
            <View style={[styles.pointer, { left: Math.max(12, Math.min(center - tipLeft, TIP - 12)) - 5 }]} />
            <Text style={type.helper}>{longDate(chosen.date)}</Text>
            <Text style={type.heading}>{count}</Text>
            <Text style={type.helper}>{sessions(count)}</Text>
            <PressableScale accessibilityRole="button" accessibilityLabel="Close study date" onPress={() => setPicked(undefined)} style={styles.close}>
              <Icon name="close" size={16} />
            </PressableScale>
          </Animated.View>
        ) : null}
      </View>
      {data.metrics.studyDays ? null : <Text style={type.helper}>Complete a study session to see it here.</Text>}

      <ListSheet visible={choosing} title="Choose month" value={data.month} options={months.map((month) => ({ value: month, label: monthName(month) }))}
        onClose={() => setChoosing(false)} onPick={onMonth} />
    </Card>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  off: { opacity: 0.35 },
  header: { flexDirection: "row", alignItems: "center" },
  arrow: { width: 40, height: 48, alignItems: "center", justifyContent: "center" },
  month: { minHeight: 48, justifyContent: "center", paddingHorizontal: spacing.xs },
  metrics: { flexDirection: "row", gap: spacing.md },
  metric: { flex: 1, gap: 2, justifyContent: "space-between" },
  allTime: { marginTop: spacing.sm, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  plot: { flexDirection: "row", paddingTop: spacing.lg },
  weekdays: { width: LABELS },
  axis: { fontFamily: type.helper.fontFamily, fontSize: 10, color: colors.muted },
  monthLabel: { position: "absolute", marginTop: 2 },
  cell: { flex: 1, borderRadius: 3, borderWidth: 1, borderColor: colors.border },
  picked: { borderWidth: 2, borderColor: colors.primaryActive },
  legend: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: spacing.xs, marginTop: spacing.sm },
  swatch: { width: 12, height: 12, borderRadius: 3, borderWidth: 1, borderColor: colors.border },
  tip: { position: "absolute", width: TIP, backgroundColor: colors.surface, borderRadius: radius.control, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: 2, zIndex: 2, ...shadows.floating },
  pointer: { position: "absolute", bottom: -6, width: 10, height: 10, backgroundColor: colors.surface, borderRightWidth: 1, borderBottomWidth: 1, borderColor: colors.border, transform: [{ rotate: "45deg" }] },
  close: { position: "absolute", top: 0, right: 0, width: 48, height: 48, alignItems: "center", justifyContent: "center" },
});
