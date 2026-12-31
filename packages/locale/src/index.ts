export const LOCALES = Object.freeze([
  "en",
  "zh",
  "zht",
  "ko",
  "de",
  "es",
  "fr",
  "it",
  "da",
  "ja",
  "pl",
  "ru",
  "uk",
  "ar",
  "no",
  "br",
  "th",
  "tr",
] as const)

export type Locale = (typeof LOCALES)[number]

export const LOCALE_COOKIE = "oc_locale"
export const LOCALE_HEADER = "x-opencode-locale" as const

const LABEL = {
  en: "English",
  zh: "简体中文",
  zht: "繁體中文",
  ko: "한국어",
  de: "Deutsch",
  es: "Español",
  fr: "Français",
  it: "Italiano",
  da: "Dansk",
  ja: "日本語",
  pl: "Polski",
  ru: "Русский",
  uk: "Українська",
  ar: "العربية",
  no: "Norsk",
  br: "Português (Brasil)",
  th: "ไทย",
  tr: "Türkçe",
} satisfies Record<Locale, string>

const TAG = {
  en: "en",
  zh: "zh-Hans",
  zht: "zh-Hant",
  ko: "ko",
  de: "de",
  es: "es",
  fr: "fr",
  it: "it",
  da: "da",
  ja: "ja",
  pl: "pl",
  ru: "ru",
  uk: "uk",
  ar: "ar",
  no: "no",
  br: "pt-BR",
  th: "th",
  tr: "tr",
} satisfies Record<Locale, string>

/**
 * @ensures result.startsWith("/")
 * @ensures keepsRootedPath: implies(pathname.startsWith("/"), result === pathname)
 * @ensures implies(!pathname.startsWith("/"), result.slice(1) === pathname)
 */
export function fix(pathname: string) {
  if (pathname.startsWith("/")) return pathname
  return `/${pathname}`
}

/**
 * @ensures result === null || result === value
 * @ensures knownLocalesAreKept: implies(value === "en" || value === "zh" || value === "zht" || value === "ko" || value === "de" || value === "es" || value === "fr" || value === "it" || value === "da", result === value)
 * @ensures otherLocalesAreKept: implies(value === "ja" || value === "pl" || value === "ru" || value === "uk" || value === "ar" || value === "no" || value === "br" || value === "th" || value === "tr", result === value)
 * @ensures onlyLocales: implies(value === "" || value === "EN" || value === "pt-BR", result === null)
 */
export function parseLocale(value: unknown): Locale | null {
  if (typeof value !== "string") return null
  if ((LOCALES as readonly string[]).includes(value)) return value as Locale
  return null
}

/** @ensures implies(pathname === "" || pathname === "/", result === null) */
export function fromPathname(pathname: string) {
  return parseLocale(fix(pathname).split("/")[1])
}

export function strip(pathname: string) {
  const locale = fromPathname(pathname)
  if (!locale) return fix(pathname)

  const next = fix(pathname).slice(locale.length + 1)
  if (!next) return "/"
  if (next.startsWith("/")) return next
  return `/${next}`
}

/**
 * @ensures neverEmpty: result.length > 0
 * @ensures implies(locale === "en", result === "English") && implies(locale === "de", result === "Deutsch") && implies(locale === "fr", result === "Français")
 * @ensures chineseScriptsDiffer: implies(locale === "zh", result === "简体中文") && implies(locale === "zht", result === "繁體中文")
 */
export function label(locale: Locale) {
  return LABEL[locale]
}

/**
 * @ensures implies(locale === "zh", result === "zh-Hans") && implies(locale === "zht", result === "zh-Hant") && implies(locale === "br", result === "pt-BR")
 * @ensures sameCodeOtherwise: implies(locale !== "zh" && locale !== "zht" && locale !== "br", result === locale)
 */
export function tag(locale: Locale) {
  return TAG[locale]
}

/**
 * @ensures (result === "rtl") === (locale === "ar")
 * @ensures result === "rtl" || result === "ltr"
 */
export function dir(locale: Locale) {
  if (locale === "ar") return "rtl"
  return "ltr"
}

/**
 * @ensures implies(input === "", result === null)
 * @ensures chinese: implies(result === "zh" || result === "zht", input.trim().toLowerCase().startsWith("zh"))
 */
function match(input: string): Locale | null {
  const value = input.trim().toLowerCase()
  if (!value) return null

  if (value.startsWith("zh")) {
    if (value.includes("hant") || value.includes("-tw") || value.includes("-hk") || value.includes("-mo")) return "zht"
    return "zh"
  }

  if (value.startsWith("ko")) return "ko"
  if (value.startsWith("de")) return "de"
  if (value.startsWith("es")) return "es"
  if (value.startsWith("fr")) return "fr"
  if (value.startsWith("it")) return "it"
  if (value.startsWith("da")) return "da"
  if (value.startsWith("ja")) return "ja"
  if (value.startsWith("pl")) return "pl"
  if (value.startsWith("ru")) return "ru"
  if (value.startsWith("uk")) return "uk"
  if (value.startsWith("ar")) return "ar"
  if (value.startsWith("tr")) return "tr"
  if (value.startsWith("th")) return "th"
  if (value.startsWith("pt")) return "br"
  if (value.startsWith("no") || value.startsWith("nb") || value.startsWith("nn")) return "no"
  if (value.startsWith("en")) return "en"
  return null
}

/** @ensures implies(languages.length === 0, result === "en") */
export function detectFromLanguages(languages: readonly string[]) {
  for (const language of languages) {
    const locale = match(language)
    if (locale) return locale
  }
  return "en"
}

export function detectFromAcceptLanguage(header: string | null) {
  if (!header) return "en"

  const items = header
    .split(",")
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((raw) => {
      const parts = raw.split(";").map((x) => x.trim())
      const lang = parts[0] ?? ""
      const q = parts
        .slice(1)
        .find((x) => x.startsWith("q="))
        ?.slice(2)
      return {
        lang,
        q: q ? Number.parseFloat(q) : 1,
      }
    })
    .sort((a, b) => b.q - a.q)

  for (const item of items) {
    if (!item.lang || item.lang === "*") continue
    const locale = match(item.lang)
    if (locale) return locale
  }

  return "en"
}

export function localeFromCookieHeader(header: string | null) {
  if (!header) return null

  const raw = header
    .split(";")
    .map((x) => x.trim())
    .find((x) => x.startsWith(`${LOCALE_COOKIE}=`))
    ?.slice(`${LOCALE_COOKIE}=`.length)

  if (!raw) return null
  return parseLocale(decodeURIComponent(raw))
}

/**
 * @ensures result.startsWith("oc_locale=" + locale + ";")
 * @ensures result.endsWith("; Path=/; Max-Age=31536000; SameSite=Lax")
 */
export function cookie(locale: Locale) {
  return `${LOCALE_COOKIE}=${encodeURIComponent(locale)}; Path=/; Max-Age=31536000; SameSite=Lax`
}

/** @ensures result === "oc_locale=; Path=/; Max-Age=0; SameSite=Lax" */
export function clearCookie() {
  return `${LOCALE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`
}
