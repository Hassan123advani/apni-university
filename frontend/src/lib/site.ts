// Use the active production address for canonical links, including on previews.
export const site = (process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
  "https://apni-university.vercel.app").replace(/\/$/, "");
