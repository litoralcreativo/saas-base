import type { ReactNode } from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";

const main = {
  backgroundColor: "#f6f7fb",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
};

const container = {
  margin: "0 auto",
  padding: "20px 0 48px",
  width: "100%",
  maxWidth: "560px",
};

const card = {
  backgroundColor: "#ffffff",
  border: "1px solid #e5e7eb",
  borderRadius: "12px",
  padding: "32px",
};

const brand = {
  fontSize: "18px",
  fontWeight: 700,
  letterSpacing: "-0.02em",
  color: "#18181b",
};

const heading = {
  fontSize: "22px",
  fontWeight: 700,
  margin: "0 0 12px",
  color: "#18181b",
};

const button = {
  backgroundColor: "#18181b",
  borderRadius: "8px",
  color: "#ffffff",
  fontSize: "14px",
  fontWeight: 600,
  padding: "12px 20px",
  textDecoration: "none",
};

const buttonSection = {
  margin: "24px 0",
};

const hr = {
  borderColor: "#e5e7eb",
  margin: "24px 0",
};

const footer = {
  fontSize: "12px",
  color: "#a1a1aa",
  margin: "0",
};

export type EmailLayoutProps = {
  preview: string;
  title: string;
  children: ReactNode;
  ctaLabel?: string;
  ctaUrl?: string;
};

export function EmailLayout({ preview, title, children, ctaLabel, ctaUrl }: EmailLayoutProps) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brand}>SaaS Base</Text>
          <Section style={card}>
            <Heading style={heading}>{title}</Heading>
            {children}
            {ctaLabel && ctaUrl ? (
              <Section style={buttonSection}>
                <Button href={ctaUrl} style={button}>
                  {ctaLabel}
                </Button>
              </Section>
            ) : null}
          </Section>
          <Hr style={hr} />
          <Text style={footer}>SaaS Base — build something great.</Text>
        </Container>
      </Body>
    </Html>
  );
}
