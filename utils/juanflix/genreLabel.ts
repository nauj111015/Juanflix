/**
 * JuanFlix: TMDb leaves some series genres in English in every language
 * ("Sci-Fi & Fantasy", "Action & Adventure"). Shown in Spanish; any other
 * genre keeps its name.
 */
const SPANISH_GENRES: Record<string, string> = {
  "sci-fi & fantasy": "Ciencia ficción y fantasía",
  "action & adventure": "Acción y aventura",
  "war & politics": "Bélica y política",
  kids: "Infantil",
  news: "Noticias",
  reality: "Reality",
  soap: "Telenovela",
  talk: "Entrevistas",
  action: "Acción",
  adventure: "Aventura",
  animation: "Animación",
  comedy: "Comedia",
  crime: "Crimen",
  documentary: "Documental",
  drama: "Drama",
  family: "Familia",
  fantasy: "Fantasía",
  history: "Historia",
  horror: "Terror",
  music: "Música",
  mystery: "Misterio",
  romance: "Romance",
  "science fiction": "Ciencia ficción",
  thriller: "Suspenso",
  war: "Bélica",
  western: "Western",
};

export const genreLabel = (genre: string): string =>
  SPANISH_GENRES[genre.trim().toLowerCase()] ?? genre;
