const IP_COUNTRY_MAP: Record<string, string> = {
  "redacted": "United States of America",
  "redacted": "Canada",
  "redacted": "United States of America",
  "redacted": "France",
  "redacted": "United States of America",
  "redacted": "United States of America",
  "redacted": "United States of America",
  "redacted": "India",
  "redacted": "United Kingdom",
  "redacted": "United States of America",
  "redacted": "India",
  "redacted": "United Kingdom",
  "redacted": "Germany",
  "redacted": "South Africa",
  "redacted": "Canada",
  "redacted": "France",
  "redacted": "United States of America",
  "redacted": "Canada",
  "redacted": "United Kingdom",
  "redacted": "United States of America",
  "198.51.100.55": "Internal Egress Proxy (US)",
  "10.240.0.60": "Internal Sensor (Corporate LAN)",
  "10.240.0.215": "Internal Sensor (Corporate LAN)",
  "redacted": "Singapore",
  "10.240.0.10": "Internal Gateway (Corporate LAN)",
  "redacted": "Singapore",
  "198.51.100.14": "Internal Egress Proxy (US)",
  "redacted": "United States of America",
  "redacted": "United States of America",
  "10.240.10.115": "Internal Sensor (Corporate LAN)",
  "redacted": "China",
  "redacted": "United States of America",
  "redacted": "Netherlands",
  "redacted": "United States of America",
  "redacted": "United States of America",
  "redacted": "Romania",
  "redacted": "Germany",
};

export function getGeoCountry(
  srcIp: string,
  triageQuestions?: { format?: string; text?: string; answer?: string }[]
): string {
  if (triageQuestions && triageQuestions.length > 0) {
    const q = triageQuestions.find(
      (item) =>
        item.format?.toUpperCase() === "COUNTRY NAME" ||
        (item.text && item.text.toLowerCase().includes("country"))
    );
    if (q && q.answer) {
      return q.answer;
    }
  }

  return IP_COUNTRY_MAP[srcIp] || "External Threat Source (WAN)";
}
