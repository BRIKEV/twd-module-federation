import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';
import { pluginModuleFederation } from '@module-federation/rsbuild-plugin';
import { pluginCoverage } from '../tooling/coverage';
import moduleFederationConfig from './module-federation.config';

const PORT = 3002;
const ORIGIN = `http://localhost:${PORT}`;

export default defineConfig({
  plugins: [pluginReact(), pluginModuleFederation(moduleFederationConfig), pluginCoverage()],
  server: {
    port: PORT,
    // The host looks for this remote on this exact port.
    strictPort: true,
    headers: { 'Access-Control-Allow-Origin': '*' },
  },
  dev: { assetPrefix: ORIGIN },
  output: { assetPrefix: ORIGIN },
});
