export default defineEventHandler(async () => {
  const appId = process.env.VITE_BASE44_APP_ID;
  const appBaseUrl = process.env.VITE_BASE44_APP_BASE_URL;

  if (!appId || !/^[a-f0-9]{24}$/i.test(appId) || !appBaseUrl) {
    throw createError({ statusCode: 500, statusMessage: "Base44 app configuration is missing" });
  }

  const url = new URL(`/api/apps/public/login-info/by-id/${appId}`, appBaseUrl);
  return await $fetch(url.toString(), { method: "GET" });
});
