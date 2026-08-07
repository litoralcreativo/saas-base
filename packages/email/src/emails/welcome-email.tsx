import { Text } from "@react-email/components";
import { EmailLayout } from "./email-layout";

export type WelcomeEmailProps = {
  name: string;
  dashboardUrl: string;
};

export function WelcomeEmail({ name, dashboardUrl }: WelcomeEmailProps) {
  return (
    <EmailLayout
      preview="Welcome to SaaS Base — your account is ready."
      title={`Welcome, ${name}!`}
      ctaLabel="Go to dashboard"
      ctaUrl={dashboardUrl}
    >
      <Text style={{ fontSize: "14px", lineHeight: "24px", color: "#52525b", margin: "0 0 16px" }}>
        Thanks for signing up. Your account is ready to go — start exploring your dashboard and make
        the most of your plan.
      </Text>
      <Text style={{ fontSize: "14px", lineHeight: "24px", color: "#52525b", margin: "0" }}>
        If you have any questions, just reply to this email.
      </Text>
    </EmailLayout>
  );
}
