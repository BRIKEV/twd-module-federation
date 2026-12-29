import path from 'node:path';
import type { RsbuildPlugin } from '@rsbuild/core';

/**
 * Coverage for twd-cli, turned on with COVERAGE=true (see `dev:ci`).
 *
 * TWD's docs use vite-plugin-istanbul. Rspack runs webpack loaders, so here a
 * small post loader does the same: it instruments the code after SWC compiled
 * it, and `window.__coverage__` appears in the browser for twd-cli to collect.
 */
export const pluginCoverage = (): RsbuildPlugin => ({
  name: 'twd-coverage',
  setup(api) {
    if (process.env.COVERAGE !== 'true') return;

    api.modifyRspackConfig((config, { appendRules }) => {
      appendRules({
        test: /\.(ts|tsx)$/,
        include: path.join(api.context.rootPath, 'src'),
        exclude: [/\.twd\.test\.ts$/, /bootstrap\.tsx?$/, /index\.tsx?$/],
        enforce: 'post',
        loader: path.resolve(__dirname, 'coverage-loader.cjs'),
      });
    });
  },
});
