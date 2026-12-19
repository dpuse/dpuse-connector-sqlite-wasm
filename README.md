# DPUse Connector SQLite Wasm

<!-- OPENING_START -->

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![CI](https://github.com/dpuse/dpuse-connector-sqlite-wasm/actions/workflows/ci.yml/badge.svg)](https://github.com/dpuse/dpuse-connector-sqlite-wasm/actions/workflows/ci.yml)
[![CodeQL](https://github.com/dpuse/dpuse-connector-sqlite-wasm/actions/workflows/codeql.yml/badge.svg)](https://github.com/dpuse/dpuse-connector-sqlite-wasm/security/code-scanning)
![Coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fdpuse%2Fdpuse-connector-sqlite-wasm%2Fmain%2Fcode-health-reports%2Fvitest%2Fbadge.json)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=dpuse_dpuse-connector-sqlite-wasm&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=dpuse_dpuse-connector-sqlite-wasm)
[![DPUse version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fapi.dpuse.app%2Fconfigs%2Fdpuse-connector-sqlite-wasm&query=%24.data.version&prefix=v&label=DPUse&color=blue)](https://github.com/dpuse/dpuse-connector-sqlite-wasm/releases/latest)

Stores data views for investigation in a SQLite database saved in the browser (OPFS).

[Report a Vulnerability](https://github.com/dpuse/dpuse-connector-sqlite-wasm/security/advisories/new) · [Open an Issue](https://github.com/dpuse/dpuse-connector-sqlite-wasm/issues)

## About DPUse

DPUse (Data Positioning & Use) is a browser-based app that gathers your data and puts it in context. You can then explore it through ready-made presentations or follow recipes to build your own data apps.

Read more in [About DPUse](https://www.dpuse.app/guide/getting-started/what-is-dpuse).

## Introduction

Stores data views for investigation in a SQLite database saved in the browser's private file system (OPFS). Data stays on this device. Only one tab can use it at a time. Lighter than DuckDB: a small download and little memory, with slower grouping on large data.

<!-- OPENING_END -->

<!-- SUPPORTED_ACTIONS_START -->

## Supported Actions

Connectors conform to a unified interface contract by implementing a specific subset of standard actions. These standardised actions allow the DPUse application to interact with any underlying data source in the same way, enabling Connectors to be built independently and loaded dynamically at runtime.

This connector is a Bidirectional connector that supports both read and write actions. Connectors can also function as a Source (read-only) or Destination (write-only), depending on the actions they support. The table below lists all connector actions and highlights those supported by this connector.

| Action                        | Supported |
| :---------------------------- | :-------: |
| Audit Object Content          |     ✓     |
| Close Store                   |     ✓     |
| Create Folder                 |           |
| Create Object                 |           |
| Describe Connection           |           |
| Drop Folder                   |           |
| Drop Object                   |     ✓     |
| Find Object                   |     ✓     |
| Get Info                      |           |
| Get Object                    |           |
| Get Readable Stream           |           |
| Get Record                    |           |
| Index Object Structure        |           |
| List Nodes                    |     ✓     |
| List Object Structure Entries |           |
| Load Object Records           |     ✓     |
| Open Store                    |     ✓     |
| Preview Object                |     ✓     |
| Query Records                 |     ✓     |
| Remove Records                |           |
| Rename Node                   |           |
| Retrieve Records              |     ✓     |
| Upsert Records                |           |
| Write Object Content          |           |

<!-- SUPPORTED_ACTIONS_END -->

<!-- USAGE_START -->

## Usage

This connector is automatically uploaded to the DPUse Engine cloud once released and becomes instantly available to all new browser app instances, with existing instances notified of the update.

You may view or clone this repository for your own purposes, such as building a new, similar connector, though there is currently no process to accept third-party connectors into DPUse at this stage.

```bash
git clone https://github.com/dpuse/dpuse-connector-sqlite-wasm.git
cd dpuse-connector-sqlite-wasm
npm install
```

_Requires [Node.js](https://nodejs.org/) 26 or later, [npm](https://www.npmjs.com/) 12 or later, and [TypeScript](https://www.typescriptlang.org/) 6.0.3 or a later 6.0 release. Later versions, including TypeScript 7, are not supported yet._

This repository is managed using the common set of actions provided by [@dpuse/dpuse-development](https://github.com/dpuse/dpuse-development). See the `scripts` block in [package.json](https://github.com/dpuse/dpuse-connector-sqlite-wasm/blob/main/package.json) for details.

### Release Status

DPUse is a new product, and this connector is a release candidate: complete and in use across DPUse, but not yet at its first stable release.

Every release is listed on the [Releases](https://github.com/dpuse/dpuse-connector-sqlite-wasm/releases) page.

<!-- USAGE_END -->

<!-- DEPENDENCY_LICENSES_START -->

## Dependency Licenses

License data is updated each time `npm run document` is run, using [CycloneDX](https://github.com/CycloneDX/cyclonedx-node-npm). The following table lists every package whose code, styles or assets are included in this project's build, as recorded by the build itself. Modules loaded at run time are not included; each documents its own. These dependencies have been checked and confirmed to use Apache-2.0 or MIT, all of which allow commercial use. All are used as published. Where the build has to adjust a dependency so it can be bundled, the adjustment only affects how its files are located and loaded, never what the code does. Developers cloning this repository should independently verify development dependencies.

| Dependency                                                       |    Version    | License(s) | Document                                                                                                                                       |
| :--------------------------------------------------------------- | :-----------: | :--------- | :--------------------------------------------------------------------------------------------------------------------------------------------- |
| [@dpuse/dpuse-shared](https://github.com/dpuse/dpuse-shared)     |    1.0.282    | MIT        | [LICENSE](https://github.com/dpuse/dpuse-connector-sqlite-wasm/blob/main/licenses/downloads/@dpuse/dpuse-shared@1.0.282-LICENSE.txt)           |
| [@sqlite.org/sqlite-wasm](https://github.com/sqlite/sqlite-wasm) | 3.55.0-build1 | Apache-2.0 | [LICENSE](https://github.com/dpuse/dpuse-connector-sqlite-wasm/blob/main/licenses/downloads/@sqlite.org/sqlite-wasm@3.55.0-build1-LICENSE.txt) |
| [valibot](https://github.com/open-circle/valibot)                |     1.6.0     | MIT        | [LICENSE](https://github.com/dpuse/dpuse-connector-sqlite-wasm/blob/main/licenses/downloads/valibot@1.6.0-LICENSE.txt)                         |

### Dependency Tree

The dependency tree below shows how each package in the table above is reached — direct and transitive — along with its installed version, release date, and update status. A package that does not ship itself, such as one whose parts are bundled separately, is left out and what ships beneath it is shown in its place. Packages flagged ❗ have a newer version available; ⚠️ indicates a package that hasn't been updated in the last 6 months or longer. Neither flag necessarily indicates a problem: we let new releases stabilise before upgrading, and some packages are mature and stable (have limited or no dependencies), so they require no active development.

- **[@dpuse/dpuse-shared](https://github.com/dpuse/dpuse-shared)** 1.0.282 — this month: 2026-12-19
    - **[valibot](https://github.com/open-circle/valibot)** 1.6.0 — this month: 2026-12-04
- **[@sqlite.org/sqlite-wasm](https://github.com/sqlite/sqlite-wasm)** 3.55.0-build1 — this month: 2026-12-09

<!-- DEPENDENCY_LICENSES_END -->

<!-- BUNDLE_START -->

## Bundle Analysis

This report is updated with each release, from the bundle the release builds, using [Sonda](https://sonda.dev/), which analyses final source maps to reveal the actual effects of tree-shaking and minification rather than relying on pre-build estimates.

_Note: Sonda's Vite reports currently exclude CSS files, since Vite does not generate source maps for CSS._

| Chunk/Module/File                                                                                                                                 | Composition                                                                                     |
| :------------------------------------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------- |
| **All 2 files**                                                                                                                                   | 2.4&nbsp;MB&nbsp;·&nbsp;gzip&nbsp;1015.2&nbsp;kB                                                |
| **dist/dpuse-connector-sqlite-wasm.es.js**                                                                                                        | 1.5&nbsp;MB&nbsp;·&nbsp;gzip&nbsp;608.0&nbsp;kB&nbsp;·&nbsp;63.3%&nbsp;of&nbsp;the&nbsp;build   |
| &nbsp;&nbsp;&nbsp;&nbsp;@sqlite.org/sqlite-wasm → <abbr title="dist/sqlite3-bundler-friendly-CKJF5XEn.mjs">…friendly-CKJF5XEn.mjs</abbr> + 1 more | `███████████████████░`&nbsp;95.7%&nbsp;·&nbsp;1.4&nbsp;MB                                       |
| &nbsp;&nbsp;&nbsp;&nbsp;src → index.ts + 1 more                                                                                                   | `░░░░░░░░░░░░░░░░░░░░`&nbsp;1.1%&nbsp;·&nbsp;17.1&nbsp;kB                                       |
| &nbsp;&nbsp;&nbsp;&nbsp;@dpuse/dpuse-shared → dist/dpuse-shared.es.js                                                                             | `░░░░░░░░░░░░░░░░░░░░`&nbsp;0.7%&nbsp;·&nbsp;10.4&nbsp;kB                                       |
| &nbsp;&nbsp;&nbsp;&nbsp;(bundler output, whitespace & JSON)                                                                                       | `░░░░░░░░░░░░░░░░░░░░`&nbsp;2.5%&nbsp;·&nbsp;38.1&nbsp;kB                                       |
| **dist/sqlite3.wasm**                                                                                                                             | 888.2&nbsp;kB&nbsp;·&nbsp;gzip&nbsp;407.1&nbsp;kB&nbsp;·&nbsp;36.7%&nbsp;of&nbsp;the&nbsp;build |

Bars show each row's share of its output file.

A file with no rows beneath it is shipped as it is, such as WebAssembly, so it has no breakdown. Source maps and type declarations are left out.

- n more = the row also holds n more files from the same package or folder, each no larger than the one named. A package can appear under several output files, each holding different files, never the same file twice.

(bundler output, whitespace & JSON) = bytes Sonda can't trace to a source file: whitespace (indentation and line breaks), code the bundler generates (region comments, the combined import/export lines, its small runtime helper and wrappers), and imported JSON such as `config.json`, which the bundler doesn't map. The JSON and the generated code are real bytes that ship; the whitespace mostly disappears once compressed.

<!-- BUNDLE_END -->

<!-- QUALITY_SECURITY_START -->

## Quality & Security

This section is updated each time `npm run document` is run. Settings come from the repository's workflow files and GitHub. Test coverage and the Fallow score are measured at the same time.

### Testing

| Check                | Status | What it does                                                                                                                                                                                         |
| :------------------- | :----- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit tests           | ✅ On  | [Vitest](https://vitest.dev) runs the unit tests. Part of the [CI workflow](https://github.com/dpuse/dpuse-connector-sqlite-wasm/actions/workflows/ci.yml) on every push and pull request to `main`. |
| Property-based tests | ❌ Off | [fast-check](https://fast-check.dev) runs many random inputs per test to find edge cases, alongside the unit tests.                                                                                  |
| Test coverage        | ✅ On  | [Vitest's V8 coverage](https://vitest.dev/guide/coverage) measures the share of source lines the unit tests run.                                                                                     |

### Code Quality

| Check         | Status | What it does                                                                                                                                                                                                                                                                                                                 |
| :------------ | :----- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Linting       | ✅ On  | [ESLint](https://eslint.org) checks the code for errors and style problems, and the [TypeScript](https://www.typescriptlang.org/) compiler type-checks the whole project. Part of the [CI workflow](https://github.com/dpuse/dpuse-connector-sqlite-wasm/actions/workflows/ci.yml) on every push and pull request to `main`. |
| Code analysis | ✅ On  | [SonarCloud](https://sonarcloud.io) checks every push for bugs, code smells and vulnerabilities.                                                                                                                                                                                                                             |

### Security Analysis

| Check           | Status | What it does                                                                                                                                                                                                      |
| :-------------- | :----- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Push protection | ✅ On  | [GitHub push protection](https://docs.github.com/en/code-security/secret-scanning/push-protection-for-repositories-and-organizations) blocks pushes that contain credentials.                                     |
| Static analysis | ✅ On  | [GitHub CodeQL](https://codeql.github.com) scans GitHub Actions and JavaScript/TypeScript for security vulnerabilities, using the extended security queries, on every push and pull request to `main` and weekly. |
| Secret scanning | ✅ On  | [GitHub secret scanning](https://docs.github.com/en/code-security/secret-scanning) detects credentials, such as API keys and tokens, committed to the repository.                                                 |

### Dependencies

| Check               | Status | What it does                                                                                                                                                                                                                                                                                                                       |
| :------------------ | :----- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vulnerability audit | ✅ On  | [npm audit](https://docs.npmjs.com/cli/commands/npm-audit) fails when a shipped dependency has any known vulnerability, or a development dependency has a high or critical one. Part of the [CI workflow](https://github.com/dpuse/dpuse-connector-sqlite-wasm/actions/workflows/ci.yml) on every push and pull request to `main`. |
| Supply chain risk   | ✅ On  | [Socket.dev](https://socket.dev) flags malicious packages, typosquatting and suspicious behaviour that may not yet have a CVE.                                                                                                                                                                                                     |
| Security alerts     | ❌ Off | [GitHub Dependabot](https://docs.github.com/en/code-security/dependabot) alerts when a dependency has a known vulnerability, using the GitHub Advisory Database.                                                                                                                                                                   |
| Dependency updates  | ❌ Off | [GitHub Dependabot](https://docs.github.com/en/code-security/dependabot) can open pull requests for new and vulnerable dependency versions. Dependencies are updated by hand with `npm run check` instead.                                                                                                                         |

### OpenSSF 🚧

[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/dpuse/dpuse-connector-sqlite-wasm/badge)](https://scorecard.dev/viewer/?uri=github.com/dpuse/dpuse-connector-sqlite-wasm)

This project is working towards the [OpenSSF Best Practices](https://www.bestpractices.dev) Passing badge, a self-certification covering security policy, vulnerability reporting, build processes, code quality, and more. Currently the [OpenSSF Scorecard](https://scorecard.dev) provides an independent automated assessment of the project's security practices and is an ongoing area of improvement.

### Reporting Vulnerabilities

Please do not open public GitHub issues for security vulnerabilities. Use [GitHub private vulnerability reporting](https://github.com/dpuse/dpuse-connector-sqlite-wasm/security/advisories/new) instead. See [SECURITY.md](./SECURITY.md) for the full disclosure policy, contact details, and expected response times.

<!-- QUALITY_SECURITY_END -->

<!-- CONTRIBUTING_LICENSE_START -->

## Contributing

This repository is maintained solely by its owner and does not, at present, accept external contributions.

For security vulnerabilities, see [Reporting Vulnerabilities](#reporting-vulnerabilities). For bugs, inconsistencies, or other feedback, [open a GitHub issue](https://github.com/dpuse/dpuse-connector-sqlite-wasm/issues) — feedback is read, but responses and fixes are at the maintainer's discretion.

## License

This project is licensed under the MIT License, permitting free use, modification, and distribution.

[MIT](./LICENSE) © 2026 Jonathan Terrell

<!-- CONTRIBUTING_LICENSE_END -->
