# Cerrajería Dos Caras (the two-faced locksmith)

[Leer en español](README.md)

**The same shop, twice.** A fictional locksmith's shop with seven security flaws and, next to it, the same shop with all seven fixed. A lab runs each attack against both and shows what happened, which code was responsible, and why. The interface and the code comments are in Spanish.

![All seven attacks get into the vulnerable shop and none into the secure one](docs/capturas/laboratorio.gif)

## The seven flaws

| | Attack | OWASP Top 10:2025 | Weakness | Fix |
|---|---|---|---|---|
| 1 | Reading someone else's order | A01 Broken Access Control | CWE-639 | The owner is part of the query |
| 2 | Giving orders to the database through the search box | A05 Injection | CWE-89 | Parameterised queries |
| 3 | Pretending to be the bank | A08 Software or Data Integrity Failures | CWE-345 | HMAC signature with a timestamp |
| 4 | Setting your own price | A06 Insecure Design | CWE-602 | The server always sets the price |
| 5 | Guessing passwords without limit | A07 Authentication Failures | CWE-307 | Temporary lockout and uniform responses |
| 6 | Slipping through a badly handled error | A10 Mishandling of Exceptional Conditions | CWE-636 | When in doubt, reject |
| 7 | Injecting a script into a review (XSS) | A05 Injection | CWE-79 | Turn the text into harmless characters (HTML escaping) |

The [audit report](docs/informe-de-auditoria.md) (in Spanish) covers each finding with evidence, impact, fix and remaining risk.

## Running it

You need [Node.js](https://nodejs.org) 24.15 or later (22.22.3 or later also works on the 22 line).

```bash
npm run preparar   # installs everything and builds the web app
npm start          # http://localhost:4000
```

Test account for the shop: `ana@ejemplo.test`, password `paraguas-azul-7`.

> [!WARNING]
> One of the two shops is insecure on purpose. The server only listens on `127.0.0.1`. Do not expose it to the internet.

## How it works

- **Both shops share the same routes.** Only six functions change, and they follow the same contract (`Decisiones`, in [`tipos.ts`](servidor/src/tipos.ts)), so every flaw can be compared file against file: [`vulnerable`](servidor/src/caras/vulnerable) and [`segura`](servidor/src/caras/segura).
- **The lab runs real attacks.** It opens a fresh shop of each kind, sends real HTTP requests, and reads the code it displays from disk.
- **There are no secrets in the repository.** The bank's key is generated on every start.
- **The secure shop logs what it detects**, without passwords or session tokens.
- **The public demo is a static recording.** `npm run demo:compilar` runs the attacks, saves the results and builds a page with no shop behind it.

| Part | Technology |
|---|---|
| Server | TypeScript, Node.js, Express, SQLite, Zod |
| Web | Angular |
| Tests | Jest, Supertest, Playwright, GitHub Actions |

## Tests

```bash
npm test                        # 34 server tests
npx playwright install chromium # first time only
npm run web:compilar && npm run demo:compilar
npm run test:e2e                # 6 journeys on desktop and mobile, plus the demo
```

Every attack is tested both ways: it **must work** against the vulnerable shop and it **must fail** against the secure one. Other tests check that the defences do not get in the way of ordinary customers.

## What it does not cover

- The database and the sessions live in memory and are lost when the server stops.
- Lockout is counted per email and IP address. It slows down one attacker, not many working together; a real shop would add two-factor authentication and breached-password checks.
- Seven flaws are not all of them. CSRF and SSRF, for example, are not covered.

---

Personal learning project, built with the help of AI. All names, addresses and products are made up. [MIT](LICENSE) licence.
