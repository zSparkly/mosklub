export type RankSlug =
  | "bronze"
  | "silver"
  | "gold"
  | "platinum"
  | "diamond"
  | "grandmaster"
  | "celestial"
  | "eternity"
  | "one-above-all";

export type HeroClass =
  | "VANGUARD"
  | "DUELIST"
  | "STRATEGIST";

export const RANKS: {
  slug: RankSlug;
  label: string;
  score: number;
}[] = [
  {
    slug: "bronze",
    label: "Bronze",
    score: 600,
  },
  {
    slug: "silver",
    label: "Silver",
    score: 700,
  },
  {
    slug: "gold",
    label: "Gold",
    score: 800,
  },
  {
    slug: "platinum",
    label: "Platinum",
    score: 900,
  },
  {
    slug: "diamond",
    label: "Diamond",
    score: 1000,
  },
  {
    slug: "grandmaster",
    label: "Grandmaster",
    score: 1100,
  },
  {
    slug: "celestial",
    label: "Celestial",
    score: 1200,
  },
  {
    slug: "eternity",
    label: "Eternity",
    score: 1300,
  },
  {
    slug: "one-above-all",
    label: "One Above All",
    score: 1400,
  },
];

const V: HeroClass = "VANGUARD";
const D: HeroClass = "DUELIST";
const S: HeroClass = "STRATEGIST";

export const HEROES: {
  slug: string;
  name: string;
  cls: HeroClass;
}[] = [
  {
    slug: "adam-warlock",
    name: "Adam Warlock",
    cls: S,
  },
  {
    slug: "angela",
    name: "Angela",
    cls: V,
  },
  {
    slug: "black-cat",
    name: "Black Cat",
    cls: D,
  },
  {
    slug: "black-panther",
    name: "Black Panther",
    cls: D,
  },
  {
    slug: "black-widow",
    name: "Black Widow",
    cls: D,
  },
  {
    slug: "blade",
    name: "Blade",
    cls: D,
  },
  {
    slug: "bruce-banner",
    name: "Hulk",
    cls: V,
  },
  {
    slug: "captain-america",
    name: "Captain America",
    cls: V,
  },
  {
    slug: "cloak-dagger",
    name: "Cloak & Dagger",
    cls: S,
  },
  {
    slug: "cyclops",
    name: "Cyclops",
    cls: D,
  },
  {
    slug: "daredevil",
    name: "Daredevil",
    cls: D,
  },
  {
    slug: "deadpool",
    name: "Deadpool",
    cls: D,
  },
  {
    slug: "tankpool",
    name: "Deadpool (Vanguard)",
    cls: V,
  },
  {
    slug: "dpspool",
    name: "Deadpool (Duelist)",
    cls: D,
  },
  {
    slug: "stratpool",
    name: "Deadpool (Strategist)",
    cls: S,
  },
  {
    slug: "devil-dinosaur",
    name: "Devil Dinosaur",
    cls: V,
  },
  {
    slug: "doctor-strange",
    name: "Doctor Strange",
    cls: V,
  },
  {
    slug: "elsa-bloodstone",
    name: "Elsa Bloodstone",
    cls: D,
  },
  {
    slug: "emma-frost",
    name: "Emma Frost",
    cls: V,
  },
  {
    slug: "gambit",
    name: "Gambit",
    cls: S,
  },
  {
    slug: "gorr",
    name: "Gorr",
    cls: D,
  },
  {
    slug: "groot",
    name: "Groot",
    cls: V,
  },
  {
    slug: "hawkeye",
    name: "Hawkeye",
    cls: D,
  },
  {
    slug: "hela",
    name: "Hela",
    cls: D,
  },
  {
    slug: "human-torch",
    name: "Human Torch",
    cls: D,
  },
  {
    slug: "invisible-woman",
    name: "Invisible Woman",
    cls: S,
  },
  {
    slug: "iron-fist",
    name: "Iron Fist",
    cls: D,
  },
  {
    slug: "iron-man",
    name: "Iron Man",
    cls: D,
  },
  {
    slug: "jeff-the-land-shark",
    name: "Jeff the Land Shark",
    cls: S,
  },
  {
    slug: "jubilee",
    name: "Jubilee",
    cls: S,
  },
  {
    slug: "loki",
    name: "Loki",
    cls: S,
  },
  {
    slug: "luna-snow",
    name: "Luna Snow",
    cls: S,
  },
  {
    slug: "magik",
    name: "Magik",
    cls: D,
  },
  {
    slug: "magneto",
    name: "Magneto",
    cls: V,
  },
  {
    slug: "mantis",
    name: "Mantis",
    cls: S,
  },
  {
    slug: "mister-fantastic",
    name: "Mister Fantastic",
    cls: D,
  },
  {
    slug: "moon-knight",
    name: "Moon Knight",
    cls: D,
  },
  {
    slug: "namor",
    name: "Namor",
    cls: D,
  },
  {
    slug: "peni-parker",
    name: "Peni Parker",
    cls: V,
  },
  {
    slug: "phoenix",
    name: "Phoenix",
    cls: D,
  },
  {
    slug: "psylocke",
    name: "Psylocke",
    cls: D,
  },
  {
    slug: "rocket-raccoon",
    name: "Rocket Raccoon",
    cls: S,
  },
  {
    slug: "rogue",
    name: "Rogue",
    cls: V,
  },
  {
    slug: "scarlet-witch",
    name: "Scarlet Witch",
    cls: D,
  },
  {
    slug: "spider-man",
    name: "Spider-Man",
    cls: D,
  },
  {
    slug: "squirrel-girl",
    name: "Squirrel Girl",
    cls: D,
  },
  {
    slug: "star-lord",
    name: "Star-Lord",
    cls: D,
  },
  {
    slug: "storm",
    name: "Storm",
    cls: D,
  },
  {
    slug: "the-hood",
    name: "The Hood",
    cls: V,
  },
  {
    slug: "the-punisher",
    name: "The Punisher",
    cls: D,
  },
  {
    slug: "the-thing",
    name: "The Thing",
    cls: V,
  },
  {
    slug: "thor",
    name: "Thor",
    cls: V,
  },
  {
    slug: "ultron",
    name: "Ultron",
    cls: S,
  },
  {
    slug: "venom",
    name: "Venom",
    cls: V,
  },
  {
    slug: "white-fox",
    name: "White Fox",
    cls: S,
  },
  {
    slug: "winter-soldier",
    name: "Winter Soldier",
    cls: D,
  },
  {
    slug: "wolverine",
    name: "Wolverine",
    cls: D,
  },
];

export type MapMode =
  | "Domination"
  | "Convoy"
  | "Convergence";

export const MAPS: {
  slug: string;
  name: string;
  mode: MapMode;
  image: string | null;
}[] = [
  // CONVERGENCE

  {
    slug: "central-park",
    name: "Central Park",
    mode: "Convergence",
    image: "/maps/central-park.webp",
  },
  {
    slug: "heart-of-heaven",
    name: "Heart of Heaven",
    mode: "Convergence",
    image: "/maps/heart-of-heaven.webp",
  },
  {
    slug: "hall-of-djalia",
    name: "Hall of Djalia",
    mode: "Convergence",
    image: "/maps/hall-of-djalia.webp",
  },
  {
    slug: "symbiotic-surface",
    name: "Symbiotic Surface",
    mode: "Convergence",
    image: "/maps/symbiotic-surface.webp",
  },
  {
    slug: "shin-shibuya",
    name: "Shin-Shibuya",
    mode: "Convergence",
    image: "/maps/shin-shibuya.webp",
  },
  {
    slug: "lower-manhattan",
    name: "Lower Manhattan",
    mode: "Convergence",
    image: "/maps/lower-manhattan.jpg",
  },

  // CONVOY

  {
    slug: "yggdrasill-path",
    name: "Yggdrasill Path",
    mode: "Convoy",
    image: "/maps/yggdrasill-path.webp",
  },
  {
    slug: "museum-of-contemplation",
    name: "Museum of Contemplation",
    mode: "Convoy",
    image: "/maps/museum-of-contemplation.webp",
  },
  {
    slug: "thebes",
    name: "Thebes",
    mode: "Convoy",
    image: "/maps/thebes.webp",
  },
  {
    slug: "spider-islands",
    name: "Spider-Islands",
    mode: "Convoy",
    image: "/maps/spider-islands.webp",
  },
  {
    slug: "midtown",
    name: "Midtown",
    mode: "Convoy",
    image: "/maps/midtown.webp",
  },
  {
    slug: "arakko",
    name: "Arakko",
    mode: "Convoy",
    image: "/maps/arakko.webp",
  },

  // DOMINATION

  {
    slug: "krakoa",
    name: "Krakoa",
    mode: "Domination",
    image: "/maps/krakoa.webp",
  },
  {
    slug: "hells-heaven",
    name: "Hell's Heaven",
    mode: "Domination",
    image: "/maps/hells-heaven.webp",
  },
  {
    slug: "birnin-tchalla",
    name: "Birnin T'Challa",
    mode: "Domination",
    image: "/maps/birnin-tchalla.webp",
  },
  {
    slug: "celestial-husk",
    name: "Celestial Husk",
    mode: "Domination",
    image: "/maps/celestial-husk.webp",
  },
  {
    slug: "god-quarry",
    name: "God Quarry",
    mode: "Domination",
    image: "/maps/god-quarry.webp",
  },
];

export const heroImg = (
  slug: string,
) => `/heroes/${slug}.webp`;

export const rankImg = (
  slug: string | null | undefined,
) => RANKS.some((rank) => rank.slug === slug)
  ? `/ranks/${slug}.webp`
  : "/ranks/unverified.svg";

export const rankScore = (
  slug: RankSlug,
) =>
  RANKS.find(
    (rank) =>
      rank.slug === slug,
  )!.score;

export const rankLabel = (
  slug: string | null | undefined,
) =>
  RANKS.find(
    (rank) =>
      rank.slug === slug,
  )?.label ?? "Não verificado";

export const heroName = (
  slug: string,
) =>
  HEROES.find(
    (hero) =>
      hero.slug === slug,
  )?.name ?? slug;

export const mapInfo = (
  slug: string,
) =>
  MAPS.find(
    (map) =>
      map.slug === (({ "empire-of-eternal-night": "central-park", "midtown-thebes": "thebes" } as Record<string, string>)[slug] ?? slug),
  );

export const mapModeLabel = (
  mode: MapMode,
) => {
  switch (mode) {
    case "Domination":
      return "Dominação";

    case "Convoy":
      return "Comboio";

    case "Convergence":
      return "Convergência";
  }
};

/**
 * Rank cujo score fica mais perto
 * da força média de MM informada.
 */
export const rankForScore = (
  score: number,
): RankSlug =>
  RANKS.reduce(
    (best, rank) =>
      Math.abs(
        rank.score -
          score,
      ) <
      Math.abs(
        best.score -
          score,
      )
        ? rank
        : best,
    RANKS[0],
  ).slug;
