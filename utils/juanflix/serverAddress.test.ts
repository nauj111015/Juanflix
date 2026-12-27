import { currentServerUrl } from "./serverAddress";

it.each([
  ["https://juanflix.duckdns.org", "https://juanflix.cl"],
  ["https://JuanFlix.DuckDNS.org/", "https://juanflix.cl"],
  ["https://juanflix.cl", "https://juanflix.cl"],
  ["http://192.168.1.97:8096", "http://192.168.1.97:8096"],
  ["not a url", "not a url"],
])("%s → %s", (stored, expected) => {
  expect(currentServerUrl(stored)).toBe(expected);
});
