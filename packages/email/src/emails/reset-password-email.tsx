import { Text } from "@react-email/components";
import { EmailLayout } from "./email-layout";

export type ResetPasswordEmailProps = {
  name: string;
  resetUrl: string;
};

export function ResetPasswordEmail({ name, resetUrl }: ResetPasswordEmailProps) {
  return (
    <EmailLayout
      preview="Reset your password to get back into your account."
      title="Reset your password"
      ctaLabel="Reset password"
      ctaUrl={resetUrl}
    >
      <Text style={{ fontSize: "14px", lineHeight: "24px", color: "#52525b", margin: "0 0 16px" }}>
        Hi {name}, we received a request to reset the password for your account. Click the button
        below to choose a new one.
      </Text>
      <Text style={{ fontSize: "14px", lineHeight: "24px", color: "#52525b", margin: "0" }}>
        This link is valid for a short time. If you didn't request a password reset, you can safely
        ignore this email.
      </Text>
    </EmailLayout>
  );
}
