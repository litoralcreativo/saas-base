import { Text } from "@react-email/components";
import { EmailLayout } from "./email-layout";

export type VerificationEmailProps = {
  name: string;
  verificationUrl: string;
};

export function VerificationEmail({ name, verificationUrl }: VerificationEmailProps) {
  return (
    <EmailLayout
      preview="Verify your email address to finish setting up your account."
      title="Verify your email"
      ctaLabel="Verify email"
      ctaUrl={verificationUrl}
    >
      <Text style={{ fontSize: "14px", lineHeight: "24px", color: "#52525b", margin: "0 0 16px" }}>
        Hi {name}, please confirm that this email address belongs to you. This link is valid for a
        short time.
      </Text>
      <Text style={{ fontSize: "14px", lineHeight: "24px", color: "#52525b", margin: "0" }}>
        If you didn't request this, you can safely ignore this email.
      </Text>
    </EmailLayout>
  );
}
