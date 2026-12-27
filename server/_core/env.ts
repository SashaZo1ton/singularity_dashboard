export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
  /** Organization access token. Its presence, with the rest, enables billing. */
  polarAccessToken: process.env.POLAR_ACCESS_TOKEN ?? "",
  polarWebhookSecret: process.env.POLAR_WEBHOOK_SECRET ?? "",
  polarProductMonthly: process.env.POLAR_PRODUCT_MONTHLY ?? "",
  polarProductYearly: process.env.POLAR_PRODUCT_YEARLY ?? "",
  /** Anything but an explicit "production" means test payments. */
  polarServer:
    process.env.POLAR_SERVER === "production"
      ? ("production" as const)
      : ("sandbox" as const),
  /** Id of the Manus schedule that may run the refresh. Unset keeps it closed. */
  heartbeatTaskUid: process.env.HEARTBEAT_TASK_UID ?? "",
  publicSiteUrl: process.env.VITE_PUBLIC_SITE_URL ?? "",
};
