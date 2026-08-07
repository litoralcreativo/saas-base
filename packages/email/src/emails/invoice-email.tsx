import { Text } from "@react-email/components";
import { EmailLayout } from "./email-layout";

export type InvoiceEmailProps = {
  name: string;
  amount: string;
  billingUrl: string;
};

export function InvoiceEmail({ name, amount, billingUrl }: InvoiceEmailProps) {
  return (
    <EmailLayout
      preview={`Your receipt for ${amount} — thank you for using SaaS Base.`}
      title="Your receipt"
      ctaLabel="View billing"
      ctaUrl={billingUrl}
    >
      <Text style={{ fontSize: "14px", lineHeight: "24px", color: "#52525b", margin: "0 0 16px" }}>
        Hi {name}, thanks for your payment of <strong>{amount}</strong>. Your subscription is up to
        date.
      </Text>
      <Text style={{ fontSize: "14px", lineHeight: "24px", color: "#52525b", margin: "0" }}>
        You can view and download invoices anytime from your billing settings.
      </Text>
    </EmailLayout>
  );
}
