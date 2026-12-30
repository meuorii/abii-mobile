import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useAccountFlow } from "@/auth/flow";
import { useAuthMotion } from "@/components/auth-motion";
import { TextLink } from "@/components/auth-screen";
import { CodeStep } from "@/components/code-step";
import { useToast } from "@/components/toast";

export default function VerifyScreen() {
  const { verification, verifyEmail, resendVerification } = useAccountFlow();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const toast = useToast();
  const motion = useAuthMotion();
  if (!verification) return <Redirect href="/login" />;
  return (
    <CodeStep
      motion={motion}
      eyebrow="Email verification"
      title="Verify your email"
      lead="Enter the six-digit code sent to:"
      email={verification.email}
      inputLabel="Verification code"
      submitLabel="Verify Email"
      resendAt={verification.resendAt}
      initialError={verification.sent ? "" : "We couldn't send a new code just now. Use your latest one, or tap Resend code."}
      greet={from === "register" && verification.sent}
      // Signing in swaps the whole stack, so there is nothing to navigate to.
      onSubmit={async (code) => {
        await verifyEmail(code);
        toast("success", "Email verified. You can now continue learning.");
      }}
      onResend={resendVerification}
      footer={<TextLink label="Back to Login" onPress={() => motion.leave(() => router.dismissTo("/login"))} />}
    />
  );
}
