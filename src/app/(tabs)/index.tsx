import { useSession } from "@/auth/session";
import { Hero } from "@/components/hero";
import { EmptyState } from "@/components/states";
import { TabScreen } from "@/components/tab-screen";

export default function HomeTab() {
  const { state } = useSession();
  const name = state.status === "signedIn" ? state.user.name : "";
  return (
    <TabScreen hero={<Hero eyebrow={name ? `Hello, ${name}!` : undefined} title="What should you study today?" description="Review the cards due today." mood="hero-dashboard" />}>
      <EmptyState title="Home is not built yet" message="Today’s Review arrives in step 3.4." />
    </TabScreen>
  );
}
