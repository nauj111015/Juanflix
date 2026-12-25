import { youtubeEmbedHtml, youtubeId } from "./youtube";

describe("youtubeId", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=10", "dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?si=abc", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ])("%s", (url, id) => expect(youtubeId(url)).toBe(id));

  it.each([
    "https://vimeo.com/12345678",
    "not a url",
    "https://www.youtube.com/watch?v=<script>",
    "https://notyoutube.com/watch?v=dQw4w9WgXcQ",
  ])("ignores %s", (url) => expect(youtubeId(url)).toBeNull());
});

it("embeds the video with an origin", () => {
  const html = youtubeEmbedHtml("dQw4w9WgXcQ", "https://juanflix.cl");
  expect(html).toContain("youtube-nocookie.com/embed/dQw4w9WgXcQ?");
  expect(html).toContain("origin=https%3A%2F%2Fjuanflix.cl");
});
