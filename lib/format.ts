import titleFormatterConfigurations from "@/data/title-formatter-configurations.json";

type TitleFormatterConfig = {
  always_uppercase: string[];
  exact_words: string[];
  small_words: string[];
};

type NormalizedTitleFormatterConfig = {
  alwaysUppercase: Set<string>;
  exactWords: Map<string, string>;
  smallWords: Set<string>;
};

const titleFormatterConfig: TitleFormatterConfig =
  titleFormatterConfigurations as TitleFormatterConfig;

const normalizedTitleFormatterConfig: NormalizedTitleFormatterConfig = {
  alwaysUppercase: new Set(
    titleFormatterConfig.always_uppercase.map((word) =>
      normalizeForLookup(word),
    ),
  ),
  exactWords: new Map(
    titleFormatterConfig.exact_words.map((word) => [
      word.normalize("NFKC").trim().toLocaleLowerCase(),
      word,
    ]),
  ),
  smallWords: new Set(
    titleFormatterConfig.small_words.map((word) => normalizeForLookup(word)),
  ),
};

const romanNumeralPattern =
  /^(?=[MDCLXVI])(M{0,4}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3}))$/i;
const ordinalPattern = /^(\d+)(ST|ND|RD|TH)$/i;

export function titleCaseValue(value: string): string {
  const normalized = value.replace(/_/g, " ");
  if (normalized !== normalized.toLocaleUpperCase()) return normalized;

  return normalized
    .toLocaleLowerCase()
    .replace(
      /(^|[\s/(-])(\p{L})/gu,
      (_, separator: string, letter: string) =>
        `${separator}${letter.toLocaleUpperCase()}`,
    );
}

function normalizeForLookup(word: string) {
  const base = word.replace(/['’]s$/i, "");
  return base.replace(/[^A-Za-z0-9]/g, "").toLocaleLowerCase();
}

function containsLettersAndDigits(word: string) {
  return /[A-Za-z]/.test(word) && /\d/.test(word);
}

function processHyphenatedWord(
  word: string,
  config: NormalizedTitleFormatterConfig,
) {
  return word
    .split("-")
    .map((part) => {
      const lookup = normalizeForLookup(part);

      if (romanNumeralPattern.test(part)) return part.toLocaleUpperCase();
      if (config.alwaysUppercase.has(lookup)) return part.toLocaleUpperCase();
      if (containsLettersAndDigits(part))
        return part.replace(/[A-Za-z]+/g, (letters) =>
          letters.toLocaleUpperCase(),
        );
      if (config.smallWords.has(lookup)) return part.toLocaleLowerCase();
      return part
        ? `${part[0].toLocaleUpperCase()}${part.slice(1).toLocaleLowerCase()}`
        : part;
    })
    .join("-");
}

function processTitleWord(
  word: string,
  config: NormalizedTitleFormatterConfig,
) {
  if (!word) return word;

  const lower = word.normalize("NFKC").trim().toLocaleLowerCase();

  if (lower === "ft" || lower === "ft.") return "Ft.";

  const exactWord = config.exactWords.get(lower);
  if (exactWord) return exactWord;

  if (romanNumeralPattern.test(word)) return word.toLocaleUpperCase();

  if (!word.includes("-") && containsLettersAndDigits(word))
    return word.replace(/[A-Za-z]+/g, (letters) => letters.toLocaleUpperCase());

  if (word.includes("-")) return processHyphenatedWord(word, config);

  const possessive = /^([A-Za-z]+)(['’]s)$/i.exec(word);
  if (possessive) {
    const [, base, possessiveSuffix] = possessive;
    const lookup = normalizeForLookup(base);
    if (config.alwaysUppercase.has(lookup))
      return `${base.toLocaleUpperCase()}${possessiveSuffix.toLocaleLowerCase()}`;
    if (config.smallWords.has(lookup))
      return `${base.toLocaleLowerCase()}${possessiveSuffix.toLocaleLowerCase()}`;
    return `${base[0].toLocaleUpperCase()}${base
      .slice(1)
      .toLocaleLowerCase()}${possessiveSuffix.toLocaleLowerCase()}`;
  }

  const lookup = normalizeForLookup(word);
  if (config.alwaysUppercase.has(lookup)) return word.toLocaleUpperCase();
  if (config.smallWords.has(lookup)) return word.toLocaleLowerCase();

  return `${word[0].toLocaleUpperCase()}${word.slice(1).toLocaleLowerCase()}`;
}

export function toTitleCase(text: string) {
  if (!text) return "";

  const processed = text.replace(
    /\(([^)]+)\)/g,
    (_, inner: string) =>
      `(${inner
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => processTitleWord(word, normalizedTitleFormatterConfig))
        .join(" ")})`,
  );

  const words = processed.split(/\s+/).filter(Boolean);
  if (!words.length) return "";

  const ordinal = ordinalPattern.exec(words[0]);
  if (ordinal) {
    words[0] = `${ordinal[1]}${ordinal[2].toLocaleLowerCase()}`;
  } else {
    words[0] = processTitleWord(words[0], normalizedTitleFormatterConfig);
  }

  for (let index = 1; index < words.length; index += 1)
    words[index] = processTitleWord(
      words[index],
      normalizedTitleFormatterConfig,
    );

  return words.join(" ");
}

export function removeInvalidTitleCharacters(text: string) {
  let cleaned = (text || "").replace(/\u00a0/g, " ");
  cleaned = cleaned.replace(/:/g, " -").replace(/\//g, "&");
  cleaned = cleaned.replace(/[\\:*?"<>|]/g, "");
  cleaned = cleaned.replace(/\s{2,}/g, " ").trim();
  return cleaned;
}

export function formatSceneTitle(rawTitle: string) {
  return toTitleCase(removeInvalidTitleCharacters(rawTitle || ""));
}
