---
layout: post
title: "Five ways to root a Coolify host"
kicker: Coordinated disclosure
summary: >-
  Five authenticated command injections in Coolify that let an ordinary user run
  commands as root on the host and on every server it manages. All five are fixed
  in v4.0.0-beta.451.
description: >-
  Writeup of CVE-2025-66209 through CVE-2025-66213, five critical authenticated
  command injections in Coolify found and disclosed by Rakan Almutairi.
---

[Coolify](https://github.com/coollabsio/coolify) is an open-source, self-hostable
platform for deploying apps, databases and services onto your own servers. To do
that it holds SSH access to every server it manages and runs shell commands on
them as root.

That design makes input handling critical. I found five places where a value a
normal user controls (a database name, a filename, a mount path) was placed into
one of those root shell commands without escaping. Each one is a full
compromise: command execution as root on the managed server, escape from the
container boundary, and from there everything Coolify can reach.

| CVE | Component | Advisory | Affected |
| --- | --- | --- | --- |
| [CVE-2025-66209](#cve-2025-66209) | Database backup | [GHSA-vm5p-43qh-7pmq](https://github.com/coollabsio/coolify/security/advisories/GHSA-vm5p-43qh-7pmq) | up to 4.0.0-beta.448 |
| [CVE-2025-66210](#cve-2025-66210) | Database import | [GHSA-q33h-22xm-4cgh](https://github.com/coollabsio/coolify/security/advisories/GHSA-q33h-22xm-4cgh) | up to 4.0.0-beta.448 |
| [CVE-2025-66211](#cve-2025-66211) | PostgreSQL init scripts | [GHSA-24mp-fc9q-c884](https://github.com/coollabsio/coolify/security/advisories/GHSA-24mp-fc9q-c884) | up to 4.0.0-beta.448 |
| [CVE-2025-66212](#cve-2025-66212) | Dynamic proxy configuration | [GHSA-q7rg-2j7p-83gp](https://github.com/coollabsio/coolify/security/advisories/GHSA-q7rg-2j7p-83gp) | up to 4.0.0-beta.450 |
| [CVE-2025-66213](#cve-2025-66213) | File storage mount path | [GHSA-cj2c-9jx8-j427](https://github.com/coollabsio/coolify/security/advisories/GHSA-cj2c-9jx8-j427) | up to 4.0.0-beta.450 |

All five share the same CWE and score:

- **Weakness:** CWE-78, OS command injection
- **CVSS:** 10.0, Critical, as reported by [The Hacker News](https://thehackernews.com/2026/01/coolify-discloses-11-critical-flaws.html)
- **Fixed in:** [v4.0.0-beta.451](https://github.com/coollabsio/coolify/releases/tag/v4.0.0-beta.451), via [coollabsio/coolify#7375](https://github.com/coollabsio/coolify/pull/7375)

## Why these matter

The scope-changed half of the vector (`SC:H/SI:H/SA:H`) is the important part.
Owning the Coolify host is bad enough, but Coolify is a control plane, so one
low-privileged account becomes root on every production server behind it. Any
team that gives developers or contractors a Coolify login to manage their own
apps was handing out fleet-wide root.

## CVE-2025-66209

**Database backup.** Database names used in backup operations were passed directly
into the shell command that runs the backup. A user with permission to manage
databases could name a database so that the backup job executed their own
commands as root on the managed server.

## CVE-2025-66210

**Database import.** The import flow built its shell command from the same
unsanitized database name. Triggering an import was enough to run arbitrary
commands as root.

## CVE-2025-66211

**PostgreSQL init scripts.** Coolify lets users attach initialization scripts to
PostgreSQL databases. The script filename was placed into a shell command without
validation, so a crafted filename executed commands as root.

## CVE-2025-66212

**Dynamic proxy configuration.** Coolify writes custom proxy configuration files to
the server. Their filenames reached the shell without escaping, which let a user
with access to proxy settings run commands as root.

## CVE-2025-66213

**File storage mount path.** When a user adds a file storage directory to an
application or service, the directory's mount path was used in a root shell
command without sanitization, giving full command execution on the host.

## Root cause

Every case is the same pattern: building shell command strings by concatenating
user input and handing them to a root shell over SSH. The fix in beta.451 added
input validation and proper shell argument escaping across the affected paths.
The durable lesson for anyone building a control plane is to pass arguments as
arrays to an exec call rather than strings to a shell, and to treat every field a
tenant can name as hostile.

## Disclosure timeline

1. **November 2025:** Found the issues and reported them privately to the Coolify maintainers through GitHub Security Advisories.
2. **November to December 2025:** Worked with the maintainers on validation, root cause and fixes.
3. **December 3, 2025:** Fixes shipped in v4.0.0-beta.451.
4. **December 21, 2025:** Public disclosure.
5. **December 23, 2025:** CVE records published.
6. **January 2026:** Covered by [The Hacker News](https://thehackernews.com/2026/01/coolify-discloses-11-critical-flaws.html) in its roundup of critical Coolify flaws.

## Remediation

Upgrade Coolify to v4.0.0-beta.451 or later. If you ran an affected version with
untrusted users, rotate the SSH keys, API tokens and credentials stored on your
managed servers.

## References

- Advisory repository: [0xrakan/coolify-cve-2025-66209-66213](https://github.com/0xrakan/coolify-cve-2025-66209-66213)
- Fix: [coollabsio/coolify#7375](https://github.com/coollabsio/coolify/pull/7375)
- Release: [v4.0.0-beta.451](https://github.com/coollabsio/coolify/releases/tag/v4.0.0-beta.451)
- CVE records: [66209](https://www.cve.org/CVERecord?id=CVE-2025-66209), [66210](https://www.cve.org/CVERecord?id=CVE-2025-66210), [66211](https://www.cve.org/CVERecord?id=CVE-2025-66211), [66212](https://www.cve.org/CVERecord?id=CVE-2025-66212), [66213](https://www.cve.org/CVERecord?id=CVE-2025-66213)
