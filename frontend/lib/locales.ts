export const locales = ["en", "am"] as const;
export type AppLocale = (typeof locales)[number];
