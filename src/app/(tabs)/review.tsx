import { Hero } from "@/components/hero";
import { EmptyState } from "@/components/states";
import { TabScreen } from "@/components/tab-screen";

export default function ReviewTab() {
  return (
    <TabScreen hero={<Hero title="A little practice, a little progress." description="One review at a time." mood="hero-review" />}>
      <EmptyState title="Review is not built yet" message="Quiz setup and questions arrive in step 3.3." />
    </TabScreen>
  );
}
