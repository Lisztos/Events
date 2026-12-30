interface CityPhoto {
  src: string;
  /** What the photo shows, for the credits. */
  subject: string;
  author: string;
  source: string;
  license: string;
  licenseUrl: string;
}

/**
 * Photos behind the names on the city picker, by city slug. Each is a square crop of a freely licensed
 * original. A city without one gets a plain dark card.
 */
export const CITY_PHOTOS: Record<string, CityPhoto | undefined> = {
  basel: {
    src: "/cities/basel.jpg",
    subject: "Basel",
    author: "Karlheinz Klingbeil",
    source: "https://commons.wikimedia.org/wiki/File:A_Cold_Day_in_Basel_2-2-2025.jpg",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  },
  cdmx: {
    src: "/cities/cdmx.jpg",
    subject: "Ciudad de México",
    author: "Gobierno CDMX",
    source: "https://commons.wikimedia.org/wiki/File:Sobrevuelos_CDMX_HJ2A6272_(39675270354).jpg",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  },
  cuernavaca: {
    src: "/cities/cuernavaca.jpg",
    subject: "Cuernavaca",
    author: "Schrödinger's cat (Makeyourself)",
    source: "https://commons.wikimedia.org/wiki/File:Cuernavaca_Catedral_de_madrugada.jpg",
    license: "CC BY-SA 2.5",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.5/",
  },
};
