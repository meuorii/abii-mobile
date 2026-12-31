// Pure rules for the account screens. The server checks everything again.
export type FieldErrors = Partial<Record<"name" | "email" | "password" | "confirm" | "ageGroup" | "acceptTerms" | "guardianConfirmed", string>>;

export type Consent = { ageGroup: "13-17" | "18+" | ""; acceptTerms: boolean; guardianConfirmed: boolean };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const emailError = (value: string) => {
  const email = value.trim().toLowerCase();
  return email.length > 254 || !EMAIL.test(email) ? "Enter a valid email address." : undefined;
};
const lengthError = (password: string) => (password.length < 8 || password.length > 128 ? "Use a password between 8 and 128 characters." : undefined);
const compact = (errors: FieldErrors) => Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as FieldErrors;

export function validateRegistration(name: string, email: string, password: string): FieldErrors {
  const length = name.trim().length;
  return compact({ name: length < 1 || length > 80 ? "Enter a name between 1 and 80 characters." : undefined, email: emailError(email), password: lengthError(password) });
}

/** Same rules and messages as the web server. */
export function validateConsent({ ageGroup, acceptTerms, guardianConfirmed }: Consent): FieldErrors {
  return compact({
    ageGroup: ageGroup ? undefined : "Choose your age group.",
    acceptTerms: acceptTerms ? undefined : "Please agree to the Terms and Privacy Policy.",
    guardianConfirmed: ageGroup === "13-17" && !guardianConfirmed ? "Please get your parent or guardian's permission first." : undefined,
  });
}

export function validateLogin(email: string, password: string): FieldErrors {
  return compact({ email: emailError(email), password: !password || password.length > 128 ? "Enter your password." : undefined });
}

export function validateNewPassword(password: string, confirm: string): FieldErrors {
  return compact({ password: lengthError(password), confirm: password !== confirm ? "The passwords do not match." : undefined });
}

const record = (value: unknown): Record<string, unknown> => (value && typeof value === "object" ? (value as Record<string, unknown>) : {});

export type Pending = { ticket: string; sent: boolean };

/** Login and registration both answer this way when the email still needs a code. */
export function pendingVerification(body: unknown, status = 200): Pending | null {
  const data = record(body);
  if (data.code !== "EMAIL_VERIFICATION_REQUIRED" || typeof data.ticket !== "string") return null;
  return { ticket: data.ticket, sent: status !== 503 && data.deliveryStatus !== "unavailable" };
}

export function fieldErrors(body: unknown): FieldErrors {
  const errors = record(record(body).errors);
  return compact(Object.fromEntries((["name", "email", "password", "ageGroup", "acceptTerms", "guardianConfirmed"] as const).map((key) => [key, typeof errors[key] === "string" ? errors[key] : undefined])));
}

export const digits = (value: string) => value.replace(/\D/g, "").slice(0, 6);

export const secondsLeft = (until: number, now: number) => Math.max(0, Math.ceil((until - now) / 1000));
