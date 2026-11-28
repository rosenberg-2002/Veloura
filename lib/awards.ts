/**
 * The award categories Veloura lists, as Wikidata item ids, grouped by ceremony.
 * Category names come from Wikidata in the reader's language; ceremony names live in messages.
 * shortcut: a hand-picked list of major film awards, not every award on Wikidata.
 */
export const CEREMONIES = [
  {
    key: "oscars",
    country: "US",
    categories: [
      "Q102427", // Best Picture
      "Q103360", // Best Director
      "Q103916", // Best Actor
      "Q103618", // Best Actress
      "Q106291", // Best Supporting Actor
      "Q106301", // Best Supporting Actress
      "Q41417", // Original Screenplay
      "Q107258", // Adapted Screenplay
      "Q105304", // International Feature Film
      "Q106800", // Animated Feature
      "Q111332", // Documentary Feature
      "Q131520", // Cinematography
      "Q281939", // Film Editing
      "Q488651", // Original Score
      "Q112243", // Original Song
      "Q277751", // Production Design
      "Q277536", // Costume Design
      "Q487136", // Makeup and Hairstyling
      "Q830079", // Sound
      "Q393686", // Visual Effects
    ],
  },
  {
    key: "globes",
    country: "US",
    categories: [
      "Q1011509", // Motion Picture – Drama
      "Q670282", // Motion Picture – Musical or Comedy
      "Q586356", // Director
      "Q593098", // Actor – Drama
      "Q463085", // Actress – Drama
      "Q723830", // Supporting Actor
      "Q387380", // Non-English Language Film
      "Q878902", // Animated Feature
    ],
  },
  {
    key: "bafta",
    country: "GB",
    categories: [
      "Q139184", // Best Film
      "Q787131", // Direction
      "Q687123", // Actress in a Leading Role
      "Q548389", // Actor in a Supporting Role
      "Q787123", // Actress in a Supporting Role
      "Q41375", // Original Screenplay
      "Q739694", // Adapted Screenplay
      "Q2663714", // Outstanding British Film
      "Q240201", // Animated Film
      "Q778870", // Cinematography
    ],
  },
  {
    key: "cannes",
    country: "FR",
    categories: [
      "Q179808", // Palme d'Or
      "Q844804", // Grand Prix
      "Q510175", // Best Director
      "Q586140", // Best Actor
      "Q840286", // Best Actress
      "Q164200", // Jury Prize
      "Q978420", // Best Screenplay
      "Q775091", // Caméra d'Or
    ],
  },
  {
    key: "venice",
    country: "IT",
    categories: [
      "Q209459", // Golden Lion
      "Q2089923", // Volpi Cup for Best Actor
      "Q2089918", // Volpi Cup for Best Actress
      "Q1060024", // Marcello Mastroianni Award
    ],
  },
  {
    key: "berlin",
    country: "DE",
    categories: [
      "Q154590", // Golden Bear
      "Q664212", // Silver Bear Grand Jury Prize
      "Q706031", // Silver Bear for Best Director
      "Q819973", // Silver Bear for Best Actor
      "Q376834", // Silver Bear for Best Actress
      "Q110961984", // Silver Bear for Best Leading Performance
      "Q2285851", // Silver Bear for Best Screenplay
    ],
  },
] as const;

export type CeremonyKey = (typeof CEREMONIES)[number]["key"];

export const AWARD_IDS: readonly string[] = CEREMONIES.flatMap((ceremony) => ceremony.categories);

export function ceremonyOf(awardId: string) {
  return CEREMONIES.find((ceremony) => (ceremony.categories as readonly string[]).includes(awardId));
}

/**
 * Drops the words every category in a ceremony shares ("Academy Award for", "Giải Oscar cho"),
 * so a list reads "Best Picture, Best Director". "Best" stays: it belongs to each name.
 */
const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

export function shortCategoryNames(names: readonly string[]): string[] {
  const words = names.map((name) => name.split(" "));
  let common = 0;
  while (words.every((list) => list.length > common + 1 && list[common] === words[0][common])) common += 1;
  if (common && words[0][common - 1] === "Best") common -= 1;
  return names.length > 2 && common >= 2 ? words.map((list) => capitalize(list.slice(common).join(" "))) : [...names];
}
