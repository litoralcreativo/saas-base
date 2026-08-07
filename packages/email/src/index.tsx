import { sendEmail } from "./client";
import { WelcomeEmail } from "./emails/welcome-email";
import { VerificationEmail } from "./emails/verification-email";
import { ResetPasswordEmail } from "./emails/reset-password-email";
import { InvoiceEmail } from "./emails/invoice-email";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export async function sendWelcomeEmail(input: { to: string; name: string }) {
  await sendEmail({
    to: input.to,
    subject: "Welcome to SaaS Base!",
    react: <WelcomeEmail name={input.name} dashboardUrl={`${APP_URL}/dashboard`} />,
  });
}

export async function sendVerificationEmail(input: { to: string; name: string; url: string }) {
  await sendEmail({
    to: input.to,
    subject: "Verify your email",
    react: <VerificationEmail name={input.name} verificationUrl={input.url} />,
  });
}

export async function sendPasswordResetEmail(input: { to: string; name: string; url: string }) {
  await sendEmail({
    to: input.to,
    subject: "Reset your password",
    react: <ResetPasswordEmail name={input.name} resetUrl={input.url} />,
  });
}

export async function sendInvoiceEmail(input: {
  to: string;
  name: string;
  amount: string;
  billingUrl?: string;
}) {
  await sendEmail({
    to: input.to,
    subject: "Your receipt from SaaS Base",
    react: (
      <InvoiceEmail
        name={input.name}
        amount={input.amount}
        billingUrl={input.billingUrl ?? `${APP_URL}/dashboard/billing`}
      />
    ),
  });
}

export { sendEmail, renderEmail } from "./client";
export { EmailLayout } from "./emails/email-layout";
export { WelcomeEmail, VerificationEmail, ResetPasswordEmail, InvoiceEmail } from "./emails";
