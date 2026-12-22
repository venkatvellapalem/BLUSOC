#!/usr/bin/env python3
"""Scan version-controlled source and visible additions for known private identifiers and credential patterns."""
import ipaddress
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
SKIPPED_SUFFIXES = {".svg", ".png", ".jpg", ".jpeg", ".gif", ".ico", ".woff", ".woff2", ".ttf", ".eot", ".pdf", ".pyc"}
# Optional and ignored by Git: one private name, host or address prefix per line.
TERMS_FILE = ROOT / ".private-terms"
PRIVATE_TERMS = tuple(TERMS_FILE.read_text(encoding="utf-8").lower().split()) if TERMS_FILE.is_file() else ()
IPV4 = re.compile(r"(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])")
RESOLVER_EXAMPLES = {"1.1.1.1", "8.8.8.8"}
CREDENTIAL_PATTERNS = (
    (re.compile(r"AKIA[0-9A-Z]{16}"), "AWS access key identifier"),
    (re.compile(r"ghp_[0-9a-zA-Z]{36}"), "GitHub token"),
    (re.compile(r"github_pat_[0-9a-zA-Z_]{40,}"), "GitHub fine-grained token"),
    (re.compile(r"-----BEGIN (?:(?:RSA|EC|DSA|OPENSSH) )?PRIVATE KEY-----"), "private key"),
)


def is_routable(address):
    try:
        return ipaddress.ip_address(address).is_global and address not in RESOLVER_EXAMPLES
    except ValueError:
        return False


def findings_for_line(line):
    categories = []
    if any(term in line.lower() for term in PRIVATE_TERMS):
        categories.append("known private identifier")
    if any(is_routable(address) for address in IPV4.findall(line)):
        categories.append("routable IPv4 address; use 192.0.2.0/24, 198.51.100.0/24 or 203.0.113.0/24")
    if re.search(r"[\w-]+\.onmicrosoft\.com", line, re.IGNORECASE):
        categories.append("Microsoft 365 tenant name")
    categories.extend(label for pattern, label in CREDENTIAL_PATTERNS if pattern.search(line))
    return categories


def main():
    try:
        result = subprocess.run(["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
                                cwd=ROOT, capture_output=True, check=True, timeout=30)
    except (OSError, subprocess.SubprocessError):
        print("Could not enumerate repository source through Git.", file=sys.stderr)
        return 1
    findings = []
    scanned = 0
    for name in sorted(set(result.stdout.decode("utf-8").split("\0")) - {""}):
        path = ROOT / name
        if not path.is_file() or path.resolve() == Path(__file__).resolve() or path.suffix.lower() in SKIPPED_SUFFIXES:
            continue
        try:
            content = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        scanned += 1
        for number, line in enumerate(content.splitlines(), 1):
            findings.extend(f"{name}:{number}: {category}" for category in findings_for_line(line))
    if findings:
        # File locations and categories are sufficient; never echo a discovered secret.
        print("\n".join(findings), file=sys.stderr)
        return 1
    print(f"Checked {scanned} repository text files against known identifier and credential patterns.")
    print("No matching patterns found. This targeted check is not a complete secret scanner.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
