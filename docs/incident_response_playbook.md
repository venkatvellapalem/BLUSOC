# Incident response playbook

What to check when one of BLUSOC's rules opens an alert in DFIR-IRIS. Treat it as a starting point: adjust the steps, approvals, and response times to your organization.

BLUSOC opens alerts. It does not block addresses, isolate machines, or reset accounts. Every containment step below is a decision for a person.

## Severity

The adapter sets the IRIS severity from the Wazuh rule level. The supplied configuration sends level 6 and above.

| Wazuh level | IRIS severity | Suggested order |
| --- | --- | --- |
| 12 and above | Critical | Look now |
| 9 to 11 | High | Next in the queue |
| 6 to 8 | Medium | The same working day |
| 3 to 5 | Low | Stays in Wazuh; not sent to IRIS |
| 0 | None | Filtered; no alert is raised |

## Blocklisted address

**Rule 110001, level 10.** Suricata saw traffic involving an address on an Emerging Threats DROP or CINS list.

1. Check the direction. An inbound probe is common. An outbound connection from one of your machines is more serious.
2. Check your firewall log. Was the connection dropped, or did it complete?
3. If it completed, find out what listens on that port and what it returned.
4. Search Wazuh for other events from the same address in the last 24 hours.

**Contain:** if your firewall allowed traffic that it should not have, block the address and fix the rule that let it in.

**Close when** the connection was dropped, or when you have confirmed that the target did not respond in a harmful way.

## Possible remote code execution or web attack

**Rule 100400, level 12.** Suricata saw a signature for code execution, or a response that looks like command output.
**Rule 100800, level 10.** Cloudflare blocked a request.

1. Read the log payload in the IRIS alert. The adapter keeps the first 4,000 characters.
2. For rule 100800, Cloudflare already stopped the request. Check that the same address did not reach your server another way.
3. For rule 100400, check the web server log for the request and its response code. A success code does not prove a compromise, and an error code does not rule one out.
4. On the server, look for a shell started by the web server account and for recently created files:

   ```bash
   ps -eo user,pid,ppid,lstart,cmd --forest | grep -E 'www-data|nginx|apache'
   find /var/www -type f -mmin -60 -ls
   ```

**Contain:** isolate the server with your endpoint tool, hypervisor, or cloud firewall so that you keep access for investigation. Copy evidence and record its SHA-256 hash before you clean anything. Replace every credential stored on the server.

**Close when** you can show that the request failed. Otherwise open a case.

## Changed system binary

**Rule 100031, level 12.** Wazuh rootcheck found a system binary that matches a trojan signature. False positives are common after package updates.

1. Compare the file with its package. No output means that the file is unchanged:

   ```bash
   dpkg -S /usr/bin/FILE      # Which package owns it?
   dpkg -V PACKAGE            # Debian and Ubuntu
   rpm -V PACKAGE             # Red Hat family
   ```

2. Check the package manager log for an update at that time.
3. If the file differs with no matching update, record its hash and look it up. Do not upload the file itself to a public service if it could contain private data.

**Contain:** if you cannot explain the change, treat the machine as compromised. Isolate it, keep a disk image, and rebuild it from a trusted source.

**Close when** the package check is clean, or an update explains the change.

## Failed Microsoft 365 sign-in

**Rule 110080, level 10.** A sign-in failed from an address outside your known proxies. A single failure is often a typing mistake or someone working from home.

1. Look for a pattern: many accounts from one address suggests password spraying; one account from many addresses suggests a targeted attack.
2. Check whether any sign-in from the same address succeeded, and whether it passed multi-factor authentication.
3. If one succeeded and the user does not recognize it, review what happened next: new inbox rules (`New-InboxRule`), app consent, and unusual mail access.

**Contain:** revoke the user's sessions, reset the password, and check their multi-factor methods. With Microsoft Graph PowerShell and Exchange Online PowerShell:

```powershell
Revoke-MgUserSignInSession -UserId user@example.com
Get-InboxRule -Mailbox user@example.com | Select-Object Name, Enabled, ForwardTo, RedirectTo, DeleteMessage
# Disable a suspicious rule first. That keeps it as evidence.
Disable-InboxRule -Mailbox user@example.com -Identity "RULE NAME"
```

**Close when** no sign-in succeeded, or the account is secured and its owner has confirmed recent activity.

If this rule is too noisy for you, replace the example proxy addresses first. They are placeholders.

## CrowdStrike detection

**Rule 100011, level 8.** High or critical severity detection.
**Rule 100019, level 8.** Possible lateral movement.

1. Open the detection in the Falcon console. It has the process tree and shows whether Falcon already blocked the activity.
2. Check the user and the machine. Was this planned admin work?
3. For lateral movement, check the destination machine too.

**Contain:** use network containment in Falcon if the activity was not blocked and you cannot explain it.

## Closing an alert

Before you close an alert in IRIS, record:

- **What it was:** a real attack that failed, a real attack that needed action, expected activity, or a false positive.
- **How you know:** the log lines, command output, or person that confirmed it.
- **What changed:** anything you blocked, reset, or rebuilt.
- **What to tune:** if it was noise, propose a narrow rule change with a test event. See the [worked example](../detection-engineering/docs/alert_fatigue_study.md).
