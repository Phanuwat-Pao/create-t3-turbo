import { getLocales } from "expo-localization";
import { Storage } from "expo-sqlite/kv-store";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "~/i18n/en.json";
import th from "~/i18n/th.json";

declare module "i18next" {
  // Extend CustomTypeOptions
  interface CustomTypeOptions {
    // custom namespace type, if you changed it
    defaultNS: "translation";
    // custom resources type
    resources: {
      translation: typeof en;
    };
    // other
  }
}

const resources = {
  en: { translation: en },
  th: { translation: th },
};

const LANGUAGE_KEY = "@app_language";

function savedLanguage() {
  try {
    return Storage.getItemSync(LANGUAGE_KEY);
  } catch {
    // An unreadable store means no saved choice: the device locale decides.
    return null;
  }
}

function pickLanguage() {
  const saved = savedLanguage();
  if (saved) {
    return saved;
  }
  const deviceLocale = getLocales()[0]?.languageTag ?? "en";
  if (deviceLocale in resources) {
    return deviceLocale;
  }
  const languageCode = deviceLocale.split("-")[0] ?? "en";
  return languageCode in resources ? languageCode : "en";
}

// The root layout imports this module, so i18next must be ready before the
// first screen renders: react-i18next binds to the instance it finds on that
// render. With the resources inline and `initAsync: false`, init finishes
// before it returns, so nothing awaits the promise it hands back.
// oxlint-disable-next-line no-named-as-default-member -- i18n.use() is the standard i18next API for plugin registration
i18n.use(initReactI18next).init({
  defaultNS: "translation",
  fallbackLng: "en",
  initAsync: false,
  interpolation: { escapeValue: false },
  lng: pickLanguage(),
  resources,
});

export { default } from "i18next";
