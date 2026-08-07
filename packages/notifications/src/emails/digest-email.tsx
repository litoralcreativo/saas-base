import { Text } from "@react-email/components";
import { EmailLayout } from "@saas/email";

export interface DigestEmailItem {
  title: string;
  body?: string;
  href?: string;
}

export type DigestEmailProps = {
  appUrl: string;
  notifications: DigestEmailItem[];
};

export function DigestEmail({ appUrl, notifications }: DigestEmailProps) {
  return (
    <EmailLayout
      preview="You have unread notifications waiting for you."
      title="Your daily digest"
      ctaLabel="View all notifications"
      ctaUrl={`${appUrl}/dashboard/notifications`}
    >
      {notifications.map((notification) => {
        const content = (
          <>
            <Text
              style={{
                fontSize: "14px",
                lineHeight: "24px",
                color: "#18181b",
                margin: "0 0 4px",
                fontWeight: 600,
              }}
            >
              {notification.title}
            </Text>
            {notification.body ? (
              <Text
                style={{
                  fontSize: "14px",
                  lineHeight: "24px",
                  color: "#52525b",
                  margin: "0",
                }}
              >
                {notification.body}
              </Text>
            ) : null}
          </>
        );

        return (
          <div key={notification.title}>
            {notification.href ? (
              <a href={`${appUrl}${notification.href}`} style={{ textDecoration: "none" }}>
                {content}
              </a>
            ) : (
              content
            )}
          </div>
        );
      })}
    </EmailLayout>
  );
}
