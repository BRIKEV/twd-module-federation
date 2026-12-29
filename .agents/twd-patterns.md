# TWD Project Patterns

## Project Configuration

npm workspaces, Rsbuild/Rspack and Module Federation. There is no Vite, so no `twd()` plugin: every app starts TWD by hand, with `startTWD` from `tooling/start-twd.ts`.

| App | Framework | Port | Entry point with TWD | Suite |
|---|---|---|---|---|
| `mfe-react-modern/` | React 19 | 3001 | `src/bootstrap.tsx` | This remote alone |
| `mfe-react-legacy/` | React 17 (pre-18 API) | 3002 | `src/bootstrap.tsx` | This remote alone |
| `mfe-vue/` | Vue 3 | 3003 | `src/bootstrap.ts` | This remote alone |
| `host/` | React 19 | 3000 | `src/bootstrap.tsx` | The composed page |

- **Never start TWD in an exposed module** (`Widget.tsx`, `mount.tsx`, `mount.ts`). The host loads those, and every call adds a sidebar.
- **Dev command**: `npm run dev` (all apps) or `npm run dev -w <remote>` (one remote)
- **Default branch**: main
- **Public folder**: `<app>/public/`. `mock-sw.js` is gitignored; generate it with `npm run setup`
- **Test discovery**: `import.meta.webpackContext('./', { recursive: true, regExp: /\.twd\.test\.ts$/ })`
- **Type-check command**: `npm run type-check`
- **Test lint**: `npm run lint:twd`
- **Closing run**: full suite

### Runner Commands

Each app has its own `twd.config.json`, whose `webServer` starts what it needs: a remote starts only itself, the host starts all four apps and waits for the remotes. A server that is already up is used and left running.

Run from the app's directory, or with `-w <app>` from the root.

```bash
# All the apps / one app
npm run test:ci
npm run test:ci -w mfe-vue

# Specific tests by name (matches "suite > test", case-insensitive; repeatable)
cd mfe-vue && npx twd-cli run --test "increments the shared counter"

# Only the tests this branch added or changed
cd mfe-vue && npx twd-cli run --changed-since origin/main

# Record a run to video (one clip per matched test, needs ffmpeg)
cd host && npx twd-cli run --record --test "updates every framework"
```

Every run writes `.twd/report/` inside the app: `run.json` (the result), `summary.md` and `index.html`. The folder is replaced on each run.

## Standard Imports

```typescript
import { twd, userEvent, screenDom, within, expect } from "twd-js";
import { describe, it, beforeEach } from "twd-js/runner";
import { reset, resetCart } from "@poc/bus";
```

Tests live next to the code, as `src/*.twd.test.ts`, with JSON mocks in `src/mocks/`.

## Where does a test go?

- In the remote, by default: everything one team can check with its own mocks.
- In the host, only what needs several remotes: they load, they share one store, one failing team does not take down the others.

## Visit Paths

```typescript
await twd.visit("/");      // the shared counter
await twd.visit("/shop");  // the shop, or this team's part of it
```

There is no router. Each `bootstrap` file listens to `popstate`, which `twd.visit()` dispatches, and mounts its UI again. Component state starts fresh on every visit. In the host the remotes are unmounted and mounted too, but their containers stay loaded.

## Standard beforeEach

```typescript
beforeEach(() => {
  twd.clearRequestMockRules();
  // The store is a module, so a visit does not reset it.
  reset("test setup"); // counter
  resetCart();         // shop
});
```

## Queries

In the host, several cards have the same buttons. Scope by the accessible name of the card:

```typescript
const vue = within(await screenDom.findByRole("region", { name: "Vue" }));
await userEvent.click(await vue.findByRole("button", { name: "+1" }));
```

React and Vue do not update the DOM at the same moment. After an action, use `findBy*` in each card, not `getBy*`.

## The other teams

In a remote, the test does the part of the teams that are not there, through `@poc/bus`:

```typescript
addToCart({ id: "p2", name: "Desk lamp", price: 3450, stock: 5 }); // products team
orderPlaced("A-1042"); // checkout team
```

To check what this team tells the others, read `getCart()`.

## Mocking

Each remote calls only its own prefix: `/api/modern/*`, `/api/legacy/*`, `/api/vue/*`. The URLs are relative, so in the host those requests go to the host's origin and the host's service worker answers them.

## Contract Validation

Each team owns a spec, `<remote>/contracts/*-3.0.json`, checked in strict `error` mode. `host/twd.config.json` uses the three of them, so a host mock cannot drift from the team that owns the API.
