import { BlockList, isIP } from "node:net";

// From https://www.cloudflare.com/ips. Cloudflare rarely changes these.
const CLOUDFLARE_RANGES = [
  "173.245.48.0/20",
  "103.21.244.0/22",
  "103.22.200.0/22",
  "103.31.4.0/22",
  "141.101.64.0/18",
  "108.162.192.0/18",
  "190.93.240.0/20",
  "188.114.96.0/20",
  "197.234.240.0/22",
  "198.41.128.0/17",
  "162.158.0.0/15",
  "104.16.0.0/13",
  "104.24.0.0/14",
  "172.64.0.0/13",
  "131.0.72.0/22",
  "2400:cb00::/32",
  "2606:4700::/32",
  "2803:f800::/32",
  "2405:b500::/32",
  "2405:8100::/32",
  "2a06:98c0::/29",
  "2c0f:f248::/32",
];

const ipType = (address: string) => (isIP(address) === 6 ? "ipv6" : "ipv4");

const cloudflare = new BlockList();
for (const range of CLOUDFLARE_RANGES) {
  const [address, prefix] = range.split("/");
  cloudflare.addSubnet(address, Number(prefix), ipType(address));
}

/**
 * Finds the visitor's address. Vercel sets x-forwarded-for to whoever connected to it, which is
 * Cloudflare for the main domain. Anyone can send cf-connecting-ip straight to Vercel, so it
 * only counts when Cloudflare made the connection.
 */
export default function visitorAddress(headers: Headers) {
  const connected = headers.get("x-forwarded-for") ?? "";
  if (isIP(connected) && cloudflare.check(connected, ipType(connected))) {
    return headers.get("cf-connecting-ip") ?? connected;
  }
  return connected;
}
