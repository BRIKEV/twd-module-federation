# TWD + Module Federation: a mini tutorial

One page made of three microfrontends (React 19, React 17 and Vue 3), joined with [Module Federation](https://module-federation.io/) and tested with [TWD (Test While Developing)](https://twd.dev/). Use it to see how each team tests its own remote alone, and how the host tests the page they make together.

![TWD sidebar on a Module Federation shop: one test adds products in React 19, sees them in the Vue cart and places the order in the React 17 form, and then the five host tests pass](docs/twd-sidebar.gif)

Those are real tests, clicking through the real page in the browser. No backend is running: TWD mocks every request.

| Step | What you get |
|---|---|
| [1. Watch tests in the browser](#1-watch-tests-in-the-browser) | A sidebar in each app that runs its tests while you code |
| [2. Read a test](#2-read-a-test) | Mock the API, use the page, check the result |
| [3. Test a federated page](#3-test-a-federated-page) | What to test in a remote, what to test in the host, and why |
| [4. Run them headlessly](#4-run-them-headlessly) | The same tests in the terminal, ready for CI |
| [5. Contract testing](#5-contract-testing) | Mocks that cannot drift from each team's OpenAPI spec |
| [6. Code coverage](#6-code-coverage) | Which lines your tests never reach |
| [7. Video of a test](#7-video-of-a-test) | A clip for whoever reviews your pull request |
| [8. All of it in CI](#8-all-of-it-in-ci) | One pipeline per app, like separate teams |

## Start

```sh
npm install
npm run setup   # copies TWD's mock service worker into each app
npm run dev
```

| App | URL | Stack | What it exposes | Tests |
|---|---|---|---|---|
| `host/` | <http://localhost:3000> | React 19 | Nothing: it is the page | 5 |
| `mfe-react-modern/` | <http://localhost:3001> | React 19 | React components | 6 |
| `mfe-react-legacy/` | <http://localhost:3002> | React 17, pre-18 API | `mount(el, props)` | 6 |
| `mfe-vue/` | <http://localhost:3003> | Vue 3 | `mount(el, props)` | 6 |

Every URL has its own TWD sidebar with its own tests. The host has two pages, the shared counter and a shop at `/shop`, and each remote has its part of both. By hand they show their error messages, because there is no API. The tests don't need one.

## 1. Watch tests in the browser

Open any of the four apps and expand the sidebar on the left:

- Press **Run All**, or the play button next to one test.
- Set **Speed** to 300 or 600 ms to follow each step.
- Click through the log of a test to see every query, event and assertion.

Now edit [`mfe-vue/src/VueWidget.twd.test.ts`](mfe-vue/src/VueWidget.twd.test.ts) and save. The page reloads with your change, ready to run again.

These apps use Rsbuild, not Vite, so the `twd()` Vite plugin does not apply. Each app needs two things instead:

1. The service worker file, `public/mock-sw.js`. `npm run setup` runs `twd-js init public` in each app. The file is in `.gitignore`, so a production build from a clean checkout cannot publish it.
2. A few lines in the entry file, such as [`mfe-vue/src/bootstrap.ts`](mfe-vue/src/bootstrap.ts):

```ts
if (import.meta.env.DEV) {
  void startTWD(
    // What `import.meta.glob` is in Vite.
    import.meta.webpackContext('./', { recursive: true, regExp: /\.twd\.test\.ts$/ }),
  );
}
```

[`tooling/start-twd.ts`](tooling/start-twd.ts) registers the service worker, waits until it controls the page and then calls `initTWD` with the tests it found. The order matters in CI: a mock registered before the worker is ready never reaches it.

## 2. Read a test

Most tests have three parts: mock, act and check. This is a shorter version of one in `VueWidget.twd.test.ts`:

```ts
it('falls back when its API fails', async () => {
  // 1. Mock the API, always before the visit
  await twd.mockRequest('vueGreeting', {
    method: 'GET',
    url: '/api/vue/greeting',
    response: { error: 'Internal server error' },
    status: 500,
  });

  // 2. Use the page as a person would
  await twd.visit('/');
  await userEvent.click(await screenDom.findByRole('button', { name: 'Reload greeting' }));

  // 3. Check what happened
  twd.should(await screenDom.findByText('api offline'), 'be.visible');
});
```

The queries come from [Testing Library](https://testing-library.com/docs/queries/about/), so they find elements by role, label or text. The suites of the three remotes are almost the same file, although one runs against React 19 hooks, one against a React 17 class and one against a Vue component.

More: [writing tests](https://twd.dev/writing-tests) and [API mocking](https://twd.dev/api-mocking).

## 3. Test a federated page

### Alone first, together after

| | In a remote | In the host |
|---|---|---|
| Runs on | Its own port. The host and the other teams can be down | Port 3000, with the three remotes running |
| Mocks | Its own API | The API of every remote it shows |
| Good for | Everything one team can check | Only what needs several teams |
| Owned by | That team | The team of the host |

The tests in [`host/src/App.twd.test.ts`](host/src/App.twd.test.ts) check what no remote can check alone: that the three load on one page, that they share one store, that a click in Vue updates both Reacts, and that one failing API does not affect the other cards.

### Only one TWD on the page

A remote starts TWD in `bootstrap`, the entry of its own page. It never does it in the module it exposes, because the host loads that module and each `initTWD` call adds a sidebar. This way the host page has only the TWD of the host.

Mocks work the same in both places. The remotes call relative URLs such as `/api/vue/greeting`, so inside the host those requests go to port 3000 and the host's service worker answers them.

### Shared dependencies

| | `react` | `vue` | `@poc/bus` |
|---|---|---|---|
| host | `singleton: true` | | `singleton: true, eager: true` |
| mfe-react-modern | `singleton: true`, uses the host's | | `singleton: true` |
| mfe-react-legacy | `singleton: false`, brings its own 17 | | `singleton: true` |
| mfe-vue | | bundled, not shared | `singleton: true` |

`@poc/bus` is a small store with no framework in it, so all of them can share one copy. If that breaks, nothing throws: each remote gets its own store and the counters stop matching. This test catches it:

```ts
it('gives every remote the same store instance', async () => {
  await twd.visit('/');

  // The host and the three remotes print the id of the store they imported.
  for (const name of ['Shared store', 'Modern React', 'Legacy React', 'Vue']) {
    const card = within(await screenDom.findByRole('region', { name }));
    twd.should(await card.findByText(instanceId), 'be.visible');
  }
});
```

Try it. Delete the `'@poc/bus'` line in [`mfe-vue/module-federation.config.ts`](mfe-vue/module-federation.config.ts) and run both suites. `npm run test:ci -w mfe-vue` still passes, because alone the remote has nothing to share. `npm run test:ci -w host` fails:

```
× Host page > gives every remote the same store instance
× Host page > updates every framework from one click in Vue
```

### When teams talk to each other

![A shop made with Module Federation, recorded by TWD: products from React 19 go to a Vue cart, a React 17 form sends the order and the Vue orders tab shows it](docs/shop.gif)

The shop at `/shop` is split in three: products (React 19), order summary (Vue 3) and checkout (React 17). They never import each other. All they share is the cart in [`packages/bus/src/cart.js`](packages/bus/src/cart.js):

| Team | Reads | Calls |
|---|---|---|
| Products | How many units are in the cart | `addToCart(product)` |
| Order summary | The lines, and the id of the last order | `setQuantity(id, quantity)` |
| Checkout | The lines and the total | `orderPlaced(orderId)` |

This makes a team easy to test alone: the test plays the part of the others. This is a shorter version of one in [`OrderSummary.twd.test.ts`](mfe-vue/src/OrderSummary.twd.test.ts):

```ts
it('opens the orders tab when another team places an order', async () => {
  await mockOrders([{ id: 'A-1042', createdAt: '2026-12-29T09:00:00Z', status: 'preparing', total: 3450 }]);
  await twd.visit('/shop');

  // What the products and checkout teams would do
  addToCart({ id: 'p2', name: 'Desk lamp', price: 3450, stock: 5 });
  orderPlaced('A-1042');

  const panel = within(await screenDom.findByRole('tabpanel', { name: 'Orders' }));
  twd.should(await panel.findByText('A-1042'), 'be.visible');
});
```

Each remote tests its own details like this, errors and validation included. Then one test in [`host/src/Shop.twd.test.ts`](host/src/Shop.twd.test.ts) buys two products across the three, to check that the pieces fit.

### React and Vue together

- Three cards have a `+1` button. Find the card by its accessible name first, then look inside with `within`, as above.
- The frameworks do not update the page at the same moment. After a click, use `findBy*` in each card: it waits, and `getBy*` does not.
- There is no router here. Each `bootstrap` listens to `popstate`, which `twd.visit()` dispatches, and mounts its UI again. Every test starts with fresh components.
- The shared store is a module, so a visit does not reset it. Each suite does it in `beforeEach`, with `reset('test setup')` or `resetCart()`.

### Two ways to expose a remote

- **A React component** ([`Widget.tsx`](mfe-react-modern/src/Widget.tsx)), when the remote and the host use the same React.
- **A `mount(el, props)` function** that returns its own cleanup ([`mount.ts`](mfe-vue/src/mount.ts)), for everything else. The host uses the same [`RemoteOutlet`](host/src/RemoteOutlet.tsx) for Vue and for React 17.

The reasons for each choice are in the comments of the `module-federation.config.ts` files. For example, the host points at `remoteEntry.js` and not at `mf-manifest.json`, so a remote that is down only breaks its own card. Stop `mfe-vue` and reload the host to see it.

## 4. Run them headlessly

```sh
npm run test:ci              # the four apps, one after another
npm run test:ci -w mfe-vue   # one team
```

[`twd-cli`](https://twd.dev/ci-execution) starts the dev server, runs the tests in headless Chrome and stops the server. A remote starts only itself. The host starts all four apps, and [`wait-for-remotes.mjs`](tooling/wait-for-remotes.mjs) makes it wait until the remotes answer. Each app writes a report to its own `.twd/report/index.html`.

Some useful options, from the folder of an app:

```sh
# Only the tests whose name matches
npx twd-cli run --test "shared counter"

# Look for flaky tests: slow down the CPU and repeat
npx twd-cli run --cpu-throttle 6 --repeat 5
```

Lint the tests in seconds, without a browser, from the root:

```sh
npm run lint:twd
```

## 5. Contract testing

A mock can be wrong and the test still passes. To avoid that, `twd-cli` checks every mock against an OpenAPI spec. Each team has its own, such as [`mfe-vue/contracts/vue-3.0.json`](mfe-vue/contracts/vue-3.0.json).

Try it. In [`mfe-vue/src/mocks/greeting.json`](mfe-vue/src/mocks/greeting.json), add a field that the Vue team's API does not have:

```diff
+ "locale": "en",
  "message": "hello from the vue mock"
```

Run `npm run test:ci -w mfe-vue`. The tests still pass, but the run now fails, once for each test that uses the mock:

```
MOCK ✗ GET /greeting (200): mock "vueGreeting"
  → response.locale: unexpected property "locale"
```

The setup is in [`mfe-vue/twd.config.json`](mfe-vue/twd.config.json):

```json
"contracts": [
  {
    "source": "./contracts/vue-3.0.json",
    "baseUrl": "/api/vue",
    "mode": "error",
    "strict": true
  }
]
```

This matters more with microfrontends, because the host mocks APIs that other teams own. [`host/twd.config.json`](host/twd.config.json) points at the same three specs, so when a team changes its contract, the old mocks of the host fail too.

More: [contract testing](https://twd.dev/contract-testing).

## 6. Code coverage

`npm run test:ci` also collects coverage. Print it, or open it as a page:

```sh
npm run collect:coverage:text
npm run collect:coverage:html   # then open coverage/index.html in each app
```

If `npm run dev` is still running, stop it first. `twd-cli` would use those servers, which have no coverage turned on.

TWD's docs use a Vite plugin for this. Here a small Rspack loader does the same job: [`tooling/coverage.ts`](tooling/coverage.ts), turned on with `COVERAGE=true`. Each app reports only its own files.

More: [coverage](https://twd.dev/coverage).

## 7. Video of a test

```sh
cd host
npx twd-cli run --record --test "updates every framework"
```

This needs [ffmpeg](https://ffmpeg.org/) 8 or later. You get one clip per test in `.twd/report/recordings/`, without the sidebar.

In a pull request, add the `record` label. The recording workflow then records the tests the branch added, app by app, and comments a link to the videos. See it in [#1](https://github.com/BRIKEV/twd-module-federation/pull/1).

The size and speed of the clips are under `record` in each `twd.config.json`.

More: [recording](https://twd.dev/recording).

## 8. All of it in CI

| Workflow | When it runs | What it does |
|---|---|---|
| [`ci.yml`](.github/workflows/ci.yml) | Pushes and pull requests to `main` | Lints, type-checks and builds. Tests each app in its own job, prints its coverage and comments the contract reports on the pull request |
| [`twd-record.yml`](.github/workflows/twd-record.yml) | A pull request gets the `record` label | Records the tests the branch added and comments a link to the videos of each app |

With npm workspaces, `twd-cli` is installed in the root `node_modules`, and the GitHub Action looks for it in the folder of the app. One step in `ci.yml` links it there.

## Project structure

```
host/                    # The page: React 19, loads the three remotes
mfe-react-modern/        # React 19 remote, exposes a component
mfe-react-legacy/        # React 17 remote, exposes mount()
mfe-vue/                 # Vue 3 remote, exposes mount()
├── contracts/           # OpenAPI spec of this team's API
├── src/                 # Code, tests (*.twd.test.ts) and mocks
└── twd.config.json      # twd-cli: dev server, contracts, coverage and recording
packages/bus/            # The counter and the cart they all share
tooling/                 # How the apps start TWD, coverage and the wait for the remotes
```

## Other commands

| Command | What it does |
|---|---|
| `npm run build` | Builds the four apps for production, without TWD |
| `npm run preview` | Serves the production builds |
| `npm run type-check` | Type-checks the four apps |
| `npm run dev -w mfe-vue` | Starts only one remote |

## Known limits

- The URLs of the remotes are `localhost`. A real deployment would set them per environment.

## Learn more

- [TWD documentation](https://twd.dev/)
- [Module Federation documentation](https://module-federation.io/)
- The same idea in single apps: [Vue](https://github.com/BRIKEV/twd-vue-example), [React Router](https://github.com/BRIKEV/twd-react-router), [Solid](https://github.com/BRIKEV/twd-solid-example) and [VanJS](https://github.com/BRIKEV/twd-vanjs-example)
