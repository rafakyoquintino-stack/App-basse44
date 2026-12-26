import { createClient } from "@base44/sdk";
import { getAppParams } from "@/lib/app-params";

const { appId, token, functionsVersion, appBaseUrl } = getAppParams();

// Do not override serverUrl with an empty string: on an external Vercel
// deployment that can make SDK API requests resolve against the Vercel origin.
// Keep the Base44 app host as the SDK's API/auth host.
export const base44 = createClient({
  appId,
  token: token ?? undefined,
  functionsVersion,
  appBaseUrl,
});
