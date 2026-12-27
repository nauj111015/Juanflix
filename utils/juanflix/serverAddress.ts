import { DEFAULT_SERVER_URL } from "@/constants/JuanFlix";

// JuanFlix's first address. The same server answers there, but some networks
// (a mine site's, a carrier's) block dynamic-DNS names while juanflix.cl goes
// through.
const OLD_HOST = "juanflix.duckdns.org";

/** The address to use for a stored one: the old DuckDNS name becomes juanflix.cl. */
export const currentServerUrl = (url: string): string => {
  try {
    return new URL(url).hostname.toLowerCase() === OLD_HOST
      ? DEFAULT_SERVER_URL
      : url;
  } catch {
    return url;
  }
};
