# Contributing

Changes should make the project easier to understand, run, or maintain. Keep claims tied to code and evidence.

## Development

Use Node.js 24, Python 3.10+, and Bash. Install dependencies from the repository root:

```bash
npm ci
python -m venv .venv
```

Activate it with `source .venv/bin/activate` on Linux/macOS, or `.venv\Scripts\Activate.ps1` in Windows PowerShell. Then run:

```bash
python -m pip install -r requirements-dev.txt
npm run dev
```

## Before opening a pull request

Run `npm run verify:all`. For a visual change, also inspect desktop and mobile layouts, keyboard navigation, reduced motion, and the relevant demo interactions.

After changing a rule or the adapter, run `npm run data:sync` to update the website. For a rule change, add a sample event that must match and one that must not, then run them through a real engine as shown in the [tuning example](detection-engineering/docs/alert_fatigue_study.md#test-it).

Use synthetic events only. Never commit real alerts, even with names removed. Use documentation addresses (`192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`) and `example.com`. To have the repository check catch your own private names, list them in a `.private-terms` file, which Git ignores.

For deployment changes, add a test for the failure or edge case you changed. Then start the `Validate` workflow by hand: it runs the full installer on fresh Ubuntu 22.04 and 24.04 machines and sends a test alert through the result.

## Pull requests

Explain the concrete problem, the resulting behavior, and the checks you ran. Include a screenshot for visible UI changes and document any runtime or configuration migration.

Describe only what the repository does. Label synthetic data and model outputs. Do not add unsupported customer, capacity, availability, or security claims.

## Reporting bugs

Include the command or route, expected behavior, actual behavior, and relevant versions. Redact tokens, credentials, private hostnames, and sensitive event data.

Use [SECURITY.md](SECURITY.md) for vulnerability reports.
