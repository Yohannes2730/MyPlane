import { getRequestConfig } from "next-intl/server";

const messages = {
  en: () => import("../messages/en.json").then((module) => module.default),
  am: () => import("../messages/am.json").then((module) => module.default),
};

export default getRequestConfig(async ({ requestLocale }) => {
  const requestedLocale = await requestLocale;
  const locale = requestedLocale === "am" ? "am" : "en";

  return {
    locale,
    messages: await messages[locale](),
  };
});
