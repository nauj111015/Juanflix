import { genreLabel } from "./genreLabel";

it.each([
  ["Sci-Fi & Fantasy", "Ciencia ficción y fantasía"],
  ["Action & Adventure", "Acción y aventura"],
  ["Comedia", "Comedia"],
  ["Anime", "Anime"],
])("%s → %s", (genre, expected) => {
  expect(genreLabel(genre)).toBe(expected);
});
