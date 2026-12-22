import rules from "@/data/rules.json";
import incidents from "@/data/sample_incidents.json";

const COPY: Record<string, { name: string; source: string; summary: string; checks: string[] }> = {
  blocklist: {
    name: "Blocklisted address",
    source: "Suricata",
    summary: "An address on a public blocklist tried to reach the network.",
    checks: [
      "Check the direction. Inbound probes are common; outbound traffic is more serious.",
      "Look in the firewall log. Was the connection dropped, or did it complete?",
      "Search Wazuh for other events from the same address in the last 24 hours.",
      "If the traffic should not have been allowed, block it and fix the firewall rule.",
    ],
  },
  "sign-in": {
    name: "Failed sign-in",
    source: "Microsoft 365",
    summary: "A sign-in failed from an address outside the known office proxies.",
    checks: [
      "Look for a pattern. Many accounts from one address suggests password spraying.",
      "Check whether any sign-in from the same address succeeded.",
      "If one did, look for new inbox rules, app consent, and unusual mail access.",
      "If the account was used by someone else, revoke its sessions and reset the password.",
    ],
  },
  rootcheck: {
    name: "Changed system file",
    source: "Wazuh rootcheck",
    summary: "A system program matches a known trojan signature.",
    checks: [
      "Compare the file with its package using dpkg -V or rpm -V.",
      "Check the package log for an update at that time. This is a common false alarm.",
      "Record the file hash and look it up.",
      "If you cannot explain the change, isolate the machine and rebuild it.",
    ],
  },
  sensor: {
    name: "Routine sensor event",
    source: "CrowdStrike",
    summary: "An informational event. Useful later, but nobody needs to act on it.",
    checks: [],
  },
  proxy: {
    name: "Office sign-in",
    source: "Microsoft 365",
    summary: "A normal sign-in through the office proxy.",
    checks: [],
  },
};

export type Sample = ReturnType<typeof getSamples>[number];

export function getSamples() {
  return incidents.map(({ key, event, alert, iris }) => {
    const shipped = rules[alert.rule.id as keyof typeof rules];
    return {
      key,
      ...COPY[key],
      event: prettyJson(event),
      alert: JSON.stringify(alert, null, 2),
      iris: iris && {
        title: iris.alert_title,
        severity: iris.alert_severity_id === 6 ? "Critical" : "High",
        tags: iris.alert_tags.split(","),
        address: iris.alert_context.src_ip,
        payload: JSON.stringify(iris, null, 2),
      },
      rule: { id: alert.rule.id, file: shipped.file, xml: shipped.xml },
      level: alert.rule.level,
      description: alert.rule.description,
      outcome: iris ? "Sent to DFIR-IRIS" : alert.rule.level ? "Kept in Wazuh" : "Filtered out",
    };
  });
}

function prettyJson(line: string) {
  return line.startsWith("{") ? JSON.stringify(JSON.parse(line), null, 2) : line;
}
