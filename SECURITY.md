# Security policy

## Scope

SENTINEL is a **simulated** security intelligence interface. It contains no scanner, no agent, no network
collection and no backend. The data it displays is generated deterministically in the browser.

That makes the relevant security surface the web application itself, not the "security product" surface:

| Area | Considered |
|---|---|
| Content injection | No HTML is rendered from data; React escapes all values |
| Data provenance | CVEs, EPSS and KEV values are static reference data; indicators use documentation IP ranges |
| Dependencies | Pinned by `package-lock.json`; CI installs from the lockfile |
| Deployment | A static bundle — no server, no secrets, no environment variables |

## Reporting

Please report vulnerabilities privately through
[GitHub Security Advisories](../../security/advisories/new), or contact the maintainer via
<https://github.com/Sleigh-stack>. Do not open a public issue for a vulnerability.

Include reproduction steps, the affected view, and the browser you observed it in.

## Out of scope

- The accuracy of the simulated estate, or the realism of generated incidents.
- Reports that the application does not actually scan or protect anything — that is intentional and
  documented in the README.

## Never commit

- Credentials, tokens or private keys of any kind.
- Real customer, employee or infrastructure data.
- Data copied from a real environment into the demonstration dataset.
