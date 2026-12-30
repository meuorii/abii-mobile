// Developer screen for checking the shared components on a phone. The text is demo content.
import { useState } from "react";
import { Text, View } from "react-native";
import { BottomSheet } from "@/components/bottom-sheet";
import { SelectCard } from "@/components/card";
import { Field, SearchToolbar } from "@/components/form";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { EmptyState, ErrorState, OfflineState } from "@/components/states";
import { Skeleton } from "@/components/skeleton";
import { useToast } from "@/components/toast";
import { Button, IconButton, Screen } from "@/components/ui";
import { spacing, type } from "@/theme";

export default function ComponentsScreen() {
  const toast = useToast();
  const [tab, setTab] = useState<"one" | "two">("one");
  const [choice, setChoice] = useState(0);
  const [search, setSearch] = useState("");
  const [sheet, setSheet] = useState(false);
  return (
    <Screen>
      <Text style={type.section}>Buttons</Text>
      {(["primary", "secondary", "outline", "ghost", "danger"] as const).map((variant) => (
        <Button key={variant} label={variant} variant={variant} onPress={() => {}} />
      ))}
      <Text style={type.section}>Search toolbar</Text>
      <SearchToolbar placeholder="Search" value={search} onChangeText={setSearch}>
        <IconButton icon="play" label="Study" variant="primary" onPress={() => {}} />
        <IconButton icon="plus" label="Add" onPress={() => {}} />
      </SearchToolbar>
      <Field label="Field" placeholder="Type here" />
      <Field label="Field with error" error="Please check this value." />
      <SegmentedTabs options={[{ value: "one", label: "First tab" }, { value: "two", label: "Second tab" }]} value={tab} onChange={setTab} />
      {[0, 1].map((index) => (
        <SelectCard key={index} title={`Choice ${index + 1}`} description="Selected card" icon="cards" selected={choice === index} onPress={() => setChoice(index)} />
      ))}
      <Text style={type.section}>Toasts and sheet</Text>
      <View style={{ gap: spacing.sm }}>
        {(["success", "info", "warning", "error"] as const).map((tone) => (
          <Button key={tone} label={`Show ${tone} toast`} variant="outline" onPress={() => toast(tone, "This is a test message.")} />
        ))}
        <Button label="Open bottom sheet" onPress={() => setSheet(true)} />
      </View>
      <Text style={type.section}>Loading, empty, error, offline</Text>
      <Skeleton height={96} />
      <Skeleton height={20} width="60%" />
      <EmptyState title="Nothing here yet" message="This is the empty state." />
      <ErrorState message="This is the error state." onRetry={() => {}} />
      <OfflineState onRetry={() => {}} />
      <BottomSheet visible={sheet} title="Bottom sheet" onClose={() => setSheet(false)}>
        <Field label="Name" />
        <Button label="Close" onPress={() => setSheet(false)} />
      </BottomSheet>
    </Screen>
  );
}
