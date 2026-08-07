import { Resend } from "resend";
import { render } from "@react-email/render";
import type { ReactElement } from "react";

let _resend: Resend | null = null;

function getResend(): Resend {
  if (_resend) return _resend;
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not set. Configure it in your environment to send email.");
  }
  _resend = new Resend(apiKey);
  return _resend;
}

export async function renderEmail(react: ReactElement): Promise<string> {
  return render(react);
}

export async function sendEmail(input: {
  to: string;
  subject: string;
  react: ReactElement;
}): Promise<void> {
  const from = process.env.EMAIL_FROM ?? "onboarding@yourdomain.com";
  const html = await renderEmail(input.react);

  const { error } = await getResend().emails.send({
    from,
    to: input.to,
    subject: input.subject,
    html,
  });

  if (error) {
    throw new Error(`Failed to send email to ${input.to}: ${error.message}`);
  }
}
