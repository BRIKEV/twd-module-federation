/** The part of Rspack's `import.meta.webpackContext` that we use. */
interface TestContext {
  (key: string): unknown;
  keys(): string[];
}

/**
 * Starts TWD without the Vite plugin. Every app calls this in its own entry,
 * only in development.
 *
 * The service worker comes first, and then the sidebar. twd-cli runs the tests
 * as soon as the sidebar appears, and a mock that is registered before the
 * worker controls the page is never sent to it.
 */
export async function startTWD(context: TestContext) {
  const tests = Object.fromEntries(
    context.keys().map((key) => [key, () => Promise.resolve(context(key))]),
  );

  const [{ twd }, { initTWD }] = await Promise.all([import('twd-js'), import('twd-js/bundled')]);
  await twd.initRequestMocking('/mock-sw.js');
  initTWD(tests, { open: false, search: true, pace: true, serviceWorker: false });
}
