import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';
import { pluginModuleFederation } from '@module-federation/rsbuild-plugin';
import { pluginCoverage } from '../tooling/coverage';
import moduleFederationConfig from './module-federation.config';

export default defineConfig({
  plugins: [pluginReact(), pluginModuleFederation(moduleFederationConfig), pluginCoverage()],
  server: {
    port: 3000,
    strictPort: true,
  },
  html: {
    title: 'TWD + Module Federation: React 19, React 17 and Vue 3',
  },
});
