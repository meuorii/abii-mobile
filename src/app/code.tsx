import { Redirect, router } from "expo-router";
import { View } from "react-native";
import { useAccountFlow } from "@/auth/flow";
import { useAuthMotion } from "@/components/auth-motion";
import { TextLink } from "@/components/auth-screen";
import { CodeStep } from "@/components/code-step";

export default function RecoveryCodeScreen() {
  const { recovery, verifyRecovery, resendRecovery } = useAccountFlow();
  const motion = useAuthMotion();
  if (!recovery) return <Redirect href="/forgot" />;
  return (
    <CodeStep
      motion={motion}
      eyebrow="Account recovery"
      title="Enter your recovery code"
      lead="We sent a code to:"
      email={recovery.email}
      inputLabel="Recovery code"
      submitLabel="Verify Code"
      resendAt={recovery.resendAt}
      greet
      onSubmit={async (code) => {
        await verifyRecovery(code);
        motion.leave(() => router.replace("/reset"));
      }}
      onResend={resendRecovery}
      extra={<View><TextLink label="Change email" onPress={() => motion.leave(() => router.dismissTo("/forgot"))} /></View>}
      footer={<TextLink label="Back to Login" onPress={() => motion.leave(() => router.dismissTo("/login"))} />}
    />
  );
}
