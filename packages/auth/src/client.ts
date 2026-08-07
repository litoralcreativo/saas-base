import { createAuthClient } from "better-auth/react";
import {
  inferAdditionalFields,
  organizationClient,
  twoFactorClient,
} from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
  plugins: [
    inferAdditionalFields<{
      user: {
        role: string;
        banned: boolean;
        twoFactorEnabled: boolean;
      };
    }>({
      user: {
        role: { type: "string" },
        banned: { type: "boolean" },
        twoFactorEnabled: { type: "boolean" },
      },
    }),
    twoFactorClient(),
    organizationClient(),
  ],
});

export { authClient as client };
