#!/usr/bin/env python3
"""
BLUSOC Wazuh to DFIR-IRIS Integration Wrapper (custom-iris)

Invoked by Wazuh integratord daemon to transform, enrich, and forward
security alerts into DFIR-IRIS case management.

Arguments (invoked by Wazuh integratord):
  sys.argv[1]: Path to temporary JSON alert file written by Wazuh
  sys.argv[2]: API key for DFIR-IRIS authentication
  sys.argv[3]: Webhook endpoint URL (e.g., https://soar-iris-01.blusoc.internal/alerts/add)

CLI Test Mode:
  python custom-iris.py --test <sample_alert.json> [--hook-url <url>] [--api-key <key>] [--send]
"""

import argparse
from datetime import datetime, timezone
import ipaddress
import json
import logging
import os
import sys
import urllib.parse
from typing import Any, Dict, List, Optional, Tuple

import requests

MAX_LOG_LENGTH = 4000
DEFAULT_TIMEOUT_SECONDS = 10
DEFAULT_CUSTOMER_ID = 1
DEFAULT_STATUS_ID = 2


def _env_flag(name: str, default: bool) -> bool:
    val = os.environ.get(name)
    if val is None:
        return default
    return val.strip().lower() in {"1", "true", "yes", "on"}

def setup_logger() -> logging.Logger:
    logger = logging.getLogger("custom-iris")
    logger.setLevel(logging.INFO)
    logger.propagate = False
    if not logger.handlers:
        formatter = logging.Formatter(
            "%(asctime)s [%(levelname)s] [custom-iris] %(message)s",
            datefmt="%Y-%m-%d %H:%M:%S",
        )
        console_handler = logging.StreamHandler(sys.stderr)
        console_handler.setFormatter(formatter)
        logger.addHandler(console_handler)

        log_path = "/var/ossec/logs/integrations.log"
        try:
            if os.path.exists(os.path.dirname(log_path)) and os.access(os.path.dirname(log_path), os.W_OK):
                file_handler = logging.FileHandler(log_path)
                file_handler.setFormatter(formatter)
                logger.addHandler(file_handler)
        except OSError:
            pass
    return logger


logger = setup_logger()


def map_severity(wazuh_level: int) -> int:
    """Use the default severity IDs seeded by IRIS 2.4: Info=2, Low=3, Medium=4, High=5, Critical=6."""
    if wazuh_level >= 12:
        return 6
    if wazuh_level >= 9:
        return 5
    if wazuh_level >= 6:
        return 4
    if wazuh_level >= 3:
        return 3
    return 2


def truncate_log(log_text: str, max_chars: int = MAX_LOG_LENGTH) -> str:
    """
    Preserves log text up to max_chars characters.
    Expands default 400-char truncation cap to 4000 characters to ensure
    deep packet inspection and PowerShell execution payloads are intact.
    """
    if not isinstance(log_text, str):
        log_text = str(log_text)
    if len(log_text) <= max_chars:
        return log_text
    return log_text[: max_chars - 3] + "..."


def is_public_ip(ip_str: str) -> bool:
    try:
        address = ipaddress.ip_address(ip_str.strip())
        return address.is_global and not address.is_multicast
    except (ValueError, AttributeError):
        return False


def strip_port(address: Any) -> Optional[str]:
    """Microsoft 365 may report ClientIP as 203.0.113.7:443 or [2001:db8::7]:443."""
    if not isinstance(address, str) or not address:
        return None
    try:
        ipaddress.ip_address(address)
        return address
    except ValueError:
        return address.rpartition(":")[0].strip("[]") or address


def enrich_ip(ip_str: Optional[str]) -> Dict[str, Any]:
    """Classify the address without inventing GeoIP or reputation results."""
    clean = ip_str.strip() if isinstance(ip_str, str) else None
    public = is_public_ip(clean) if clean else False
    return {
        "ip": clean,
        "is_public": public,
        "classification": "public" if public else "internal_private" if clean else "unknown",
        "country": "Unknown" if public or not clean else "Internal Network",
        "country_code": "XX",
        "city": "Unknown",
        "asn": "Unknown",
        "enrichment_source": "not_queried",
    }


def format_endpoint(address: Optional[str], port: Optional[int]) -> str:
    if not address:
        return "not reported"
    return f"{address} port {port}" if port else address


def extract_telemetry_fields(alert_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Extracts core network and signature fields from nested Wazuh alert structures.
    Supports data sub-dictionary, top-level attributes, and nested raw JSON logs.
    """
    data_block = alert_data.get("data", {})
    if not isinstance(data_block, dict):
        data_block = {}

    office365 = data_block.get("office365")
    src_ip = (
        data_block.get("src_ip")
        or data_block.get("srcip")
        or data_block.get("source_ip")
        or data_block.get("client_ip")
        or strip_port(office365.get("ClientIP") if isinstance(office365, dict) else None)
        or alert_data.get("src_ip")
    )
    dest_ip = (
        data_block.get("dest_ip")
        or data_block.get("dstip")
        or data_block.get("dst_ip")
        or data_block.get("destination_ip")
        or alert_data.get("dest_ip")
    )
    src_port = (
        data_block.get("src_port")
        or data_block.get("srcport")
        or alert_data.get("src_port")
    )
    dest_port = (
        data_block.get("dest_port")
        or data_block.get("dstport")
        or data_block.get("dst_port")
        or alert_data.get("dest_port")
    )

    alert_sub = data_block.get("alert")
    if isinstance(alert_sub, dict):
        signature = alert_sub.get("signature")
        signature_id = alert_sub.get("signature_id")
    else:
        signature = None
        signature_id = None

    if not signature:
        signature = (
            data_block.get("signature")
            or alert_data.get("rule", {}).get("description")
            or alert_data.get("short_title")
            or alert_data.get("title")
        )

    if not signature_id:
        signature_id = (
            data_block.get("signature_id")
            or alert_data.get("rule", {}).get("id")
            or alert_data.get("id")
        )

    full_log = alert_data.get("full_log") or alert_data.get("raw_log") or alert_data.get("log")
    if full_log and isinstance(full_log, str) and (not src_ip or not dest_ip or not signature):
        try:
            parsed_log = json.loads(full_log)
            if isinstance(parsed_log, dict):
                src_ip = src_ip or parsed_log.get("src_ip") or parsed_log.get("srcip")
                dest_ip = dest_ip or parsed_log.get("dest_ip") or parsed_log.get("dstip")
                src_port = src_port or parsed_log.get("src_port") or parsed_log.get("srcport")
                dest_port = dest_port or parsed_log.get("dest_port") or parsed_log.get("dstport")
                if not signature:
                    log_alert = parsed_log.get("alert")
                    if isinstance(log_alert, dict):
                        signature = log_alert.get("signature")
                        signature_id = signature_id or log_alert.get("signature_id")
        except (json.JSONDecodeError, TypeError):
            pass

    formatted_sig_id = (
        int(signature_id)
        if signature_id is not None and str(signature_id).isdigit()
        else (str(signature_id) if signature_id is not None else 0)
    )

    return {
        "src_ip": str(src_ip) if src_ip else None,
        "dest_ip": str(dest_ip) if dest_ip else None,
        "src_port": int(src_port) if src_port and str(src_port).isdigit() else None,
        "dest_port": int(dest_port) if dest_port and str(dest_port).isdigit() else None,
        "signature": str(signature) if signature else "Unspecified Event Signature",
        "signature_id": formatted_sig_id,
    }


def build_iris_payload(
    alert_data: Dict[str, Any],
    max_log_length: int = MAX_LOG_LENGTH,
    customer_id: int = DEFAULT_CUSTOMER_ID,
) -> Dict[str, Any]:
    """
    Transforms raw Wazuh alert data into DFIR-IRIS /alerts/add REST format.
    Applies the 4000-character description cap, address classification, severity translation,
    and IOC mapping.
    """
    rule_block = alert_data.get("rule", {})
    if not isinstance(rule_block, dict):
        rule_block = {}

    wazuh_level = rule_block.get("level", alert_data.get("level", 3))
    try:
        wazuh_level = int(wazuh_level)
    except (ValueError, TypeError):
        wazuh_level = 3

    iris_severity_id = map_severity(wazuh_level)
    telemetry = extract_telemetry_fields(alert_data)
    src_ip = telemetry["src_ip"]
    dest_ip = telemetry["dest_ip"]
    src_port = telemetry["src_port"]
    dest_port = telemetry["dest_port"]
    signature = telemetry["signature"]
    signature_id = telemetry["signature_id"]

    src_geo = enrich_ip(src_ip)
    dest_geo = enrich_ip(dest_ip)

    agent_block = alert_data.get("agent", {})
    agent_name = agent_block.get("name", "Unknown sensor") if isinstance(agent_block, dict) else "Unknown sensor"
    agent_ip = agent_block.get("ip", "Unknown") if isinstance(agent_block, dict) else "Unknown"
    alert_id = str(alert_data.get("id", "0"))
    rule_id = str(rule_block.get("id", signature_id))

    raw_log = alert_data.get("full_log") or alert_data.get("raw_log") or alert_data.get("log") or json.dumps(alert_data)
    truncated_raw_log = truncate_log(str(raw_log), max_chars=max_log_length)

    title = f"[Wazuh L{wazuh_level}] {signature} on {agent_name}"
    description_lines = [
        f"Alert Rule ID: {rule_id} (Level {wazuh_level})",
        f"Signature: {signature} (SID: {signature_id})",
        f"Reporting Sensor: {agent_name} ({agent_ip})",
        f"Source: {format_endpoint(src_ip, src_port)}",
        f"Destination: {format_endpoint(dest_ip, dest_port)}",
        "",
        "Log Payload:",
        truncated_raw_log,
    ]
    description = "\n".join(description_lines)

    iocs: List[Dict[str, Any]] = []
    for value, ioc_description in ((src_ip, "Source IP"), (dest_ip if dest_geo["is_public"] else None, "Destination Public IP")):
        if not value:
            continue
        try:
            version = ipaddress.ip_address(value).version
        except ValueError:
            continue
        type_id = os.environ.get(f"IRIS_IOC_IPV{version}_TYPE_ID")
        if type_id and type_id.isdigit() and int(type_id) > 0:
            iocs.append({"ioc_value": value, "ioc_type_id": int(type_id), "ioc_description": ioc_description})

    mitre_block = rule_block.get("mitre", {})
    tags: List[str] = ["Wazuh", f"Level-{wazuh_level}"]
    if isinstance(mitre_block, dict):
        mitre_ids = mitre_block.get("id", [])
        if isinstance(mitre_ids, list):
            tags.extend([str(t) for t in mitre_ids])
        elif isinstance(mitre_ids, str):
            tags.append(mitre_ids)

    timestamp = alert_data.get("timestamp") or datetime.now(timezone.utc).isoformat()

    payload = {
        "alert_title": title,
        "alert_description": description,
        "alert_source": "Wazuh-BLUSOC",
        "alert_source_ref": alert_id,
        "alert_severity_id": iris_severity_id,
        "alert_status_id": DEFAULT_STATUS_ID,
        "alert_customer_id": customer_id,
        "alert_source_event_time": timestamp,
        "alert_tags": ",".join(tags),
        "alert_iocs": iocs,
        "alert_context": {
            "wazuh_level": wazuh_level,
            "rule_id": rule_id,
            "agent_name": agent_name,
            "agent_ip": agent_ip,
            "src_ip": src_ip,
            "dest_ip": dest_ip,
            "src_port": src_port,
            "dest_port": dest_port,
            "signature": signature,
            "signature_id": signature_id,
            "src_geo": src_geo,
            "dest_geo": dest_geo,
            "raw_log_length": len(str(raw_log)),
            "truncated": len(str(raw_log)) > max_log_length,
        },
    }
    return payload


def send_iris_alert(
    payload: Dict[str, Any],
    hook_url: str,
    api_key: str,
    timeout: int = DEFAULT_TIMEOUT_SECONDS,
    verify_ssl: Optional[bool] = None,
) -> requests.Response:
    """
    Transports payload to DFIR-IRIS endpoint via HTTP POST.
    Supplies Bearer Authorization and X-IRIS-AUTH headers.
    TLS certificate verification is enabled by default; set IRIS_VERIFY_SSL=false
    or pass --insecure only for trusted lab/self-signed environments.
    """
    if verify_ssl is None:
        verify_ssl = _env_flag("IRIS_VERIFY_SSL", True)
    if not verify_ssl:
        logger.warning("TLS certificate verification is disabled for IRIS endpoint requests.")

    headers = {
        "Authorization": f"Bearer {api_key}",
        "X-IRIS-AUTH": api_key,
        "Content-Type": "application/json",
        "User-Agent": "BLUSOC-Wazuh-Integrator/1.0",
    }
    logger.info("Dispatching alert '%s' to %s", payload.get("alert_title"), hook_url)
    response = requests.post(
        hook_url,
        json=payload,
        headers=headers,
        timeout=timeout,
        verify=verify_ssl,
    )
    response.raise_for_status()
    body = response.json()
    if not isinstance(body, dict) or body.get("status") not in ("success", "Success"):
        raise requests.exceptions.HTTPError("IRIS rejected the alert submission", response=response)
    return response


def parse_arguments(argv: List[str]) -> Tuple[str, str, str, bool, bool, bool]:
    """
    Parses command line arguments supporting both Wazuh standard integratord
    invocation and standalone CLI testing modes.

    Returns:
      (alert_file, api_key, hook_url, test_mode, send_flag, verify_ssl)
    """
    if len(argv) > 1 and argv[1] in ("--test", "-t"):
        parser = argparse.ArgumentParser(description="BLUSOC DFIR-IRIS Integration Test CLI")
        parser.add_argument("--test", "-t", required=True, help="Path to sample alert JSON file")
        parser.add_argument(
            "--hook-url",
            default=os.environ.get("IRIS_API_URL", "https://soar-iris-01.blusoc.internal/alerts/add"),
            help="DFIR-IRIS webhook URL",
        )
        parser.add_argument("--api-key", default=os.environ.get("IRIS_API_KEY"), help="DFIR-IRIS API key")
        parser.add_argument("--send", action="store_true", help="Send HTTP request instead of dry-run")
        parser.add_argument("--insecure", action="store_true", help="Disable TLS certificate verification (not recommended)")
        args = parser.parse_args(argv[1:])
        api_key = args.api_key
        if args.send and not api_key:
            print("Error: --api-key or IRIS_API_KEY is required when --send is used.", file=sys.stderr)
            sys.exit(1)
        verify_ssl = False if args.insecure else _env_flag("IRIS_VERIFY_SSL", True)
        return args.test, api_key or "", args.hook_url, True, args.send, verify_ssl

    if len(argv) >= 4:
        verify_ssl = _env_flag("IRIS_VERIFY_SSL", True)
        return argv[1], os.environ.get("IRIS_API_KEY") or argv[2], argv[3], False, True, verify_ssl

    if len(argv) == 2 and not argv[1].startswith("-"):
        return argv[1], "", os.environ.get("IRIS_API_URL", "https://soar-iris-01.blusoc.internal/alerts/add"), True, False, _env_flag("IRIS_VERIFY_SSL", True)

    print(
        "Usage (Wazuh Integratord): python custom-iris.py <alert_file> <api_key> <hook_url>\n"
        "Usage (CLI Test Mode):   python custom-iris.py --test <sample_alert.json> [--hook-url <url>] [--api-key <key>] [--send] [--insecure]",
        file=sys.stderr,
    )
    sys.exit(1)


def main() -> int:
    alert_file, api_key, hook_url, test_mode, should_send, verify_ssl = parse_arguments(sys.argv)

    if not os.path.exists(alert_file):
        logger.error("Alert file does not exist: %s", alert_file)
        return 1

    try:
        with open(alert_file, "r", encoding="utf-8") as f:
            raw_content = f.read().strip()
            if not raw_content:
                logger.error("Alert file is empty: %s", alert_file)
                return 1
            alert_data = json.loads(raw_content)
    except Exception as exc:
        logger.error("Failed to parse alert file JSON: %s", exc)
        return 1

    if not isinstance(alert_data, dict):
        logger.error("The alert JSON must be an object.")
        return 1

    payload = build_iris_payload(alert_data, max_log_length=MAX_LOG_LENGTH, customer_id=int(os.environ.get("IRIS_CUSTOMER_ID", str(DEFAULT_CUSTOMER_ID))))

    if test_mode and not should_send:
        print(json.dumps(payload, indent=2))
        logger.info("Test mode dry-run completed successfully.")
        return 0

    if not api_key:
        logger.error("API key is required to send alerts. Provide argv[2], --api-key, or IRIS_API_KEY.")
        return 1

    try:
        response = send_iris_alert(payload, hook_url, api_key, verify_ssl=verify_ssl)
        logger.info("Alert posted successfully. HTTP status: %d", response.status_code)
        return 0
    except requests.exceptions.RequestException as exc:
        logger.error("Failed to forward alert to DFIR-IRIS endpoint: %s", exc)
        return 2


if __name__ == "__main__":
    sys.exit(main())
