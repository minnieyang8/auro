// Error reports only. The app holds private writing, so nothing a person typed is sent.
export const sentryOptions = {
  // A DSN only allows sending reports; it is safe to publish.
  dsn: "https://5d8afbfb9c60055aec055b0e6792b882@o4512269950648320.ingest.us.sentry.io/4512673049739264",
  enabled: process.env.NODE_ENV === "production",
  maxBreadcrumbs: 0,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    genAI: { inputs: false, outputs: false },
  },
};
