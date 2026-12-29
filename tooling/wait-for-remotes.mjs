/**
 * Waits until every remote serves its container, then exits.
 *
 * twd-cli only waits for the host's URL. Without this, the host could answer
 * first and show "failed to load" for a remote that is still compiling.
 */
const remotes = [3001, 3002, 3003].map((port) => `http://localhost:${port}/remoteEntry.js`);
const deadline = Date.now() + 60_000;

for (const url of remotes) {
  for (;;) {
    const ok = await fetch(url).then((res) => res.ok, () => false);
    if (ok) break;
    if (Date.now() > deadline) {
      console.error(`${url} did not answer in 60 seconds`);
      process.exit(1);
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}
