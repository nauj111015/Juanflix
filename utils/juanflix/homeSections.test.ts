import { juanflixHomeSections, pickHomeGenres } from "./homeSections";

describe("pickHomeGenres", () => {
  it("puts the usual genres first, in their order, whatever the case", () => {
    expect(
      pickHomeGenres(["Drama", "Western", "acción", "Comedia", "Música"]),
    ).toEqual(["acción", "Comedia", "Drama", "Western", "Música"]);
  });

  it("fills up with the others and stops at the row count", () => {
    expect(pickHomeGenres(["A", "B", "C", "D", "E", "F", "G"])).toHaveLength(5);
  });

  it("is empty without genres", () => {
    expect(pickHomeGenres([])).toEqual([]);
  });
});

describe("juanflixHomeSections", () => {
  const t = ((key: string) => key) as never;
  const api = {} as never;

  it("gives My list, a ranked Top 10 of movies and of series, then a row per genre", () => {
    const sections = juanflixHomeSections(api, "u1", ["Acción", "Terror"], t);
    expect(sections.map((s) => [s.title, Boolean(s.ranked)])).toEqual([
      ["juanflix.home_my_list", false],
      ["juanflix.home_top_10_movies", true],
      ["juanflix.home_top_10_series", true],
      ["Acción", false],
      ["Terror", false],
    ]);
  });

  it("keys each row by user, so profiles never share one", () => {
    const [a] = juanflixHomeSections(api, "u1", [], t);
    const [b] = juanflixHomeSections(api, "u2", [], t);
    expect(a.queryKey).not.toEqual(b.queryKey);
  });
});
