const { createInstrumenter } = require('istanbul-lib-instrument');

/** Adds Istanbul counters to a module and keeps its source map. */
module.exports = function coverageLoader(source, inputMap) {
  // vue-loader sends the script of a .vue file here more than once: as a module
  // that only re-exports it, and again after it was instrumented.
  if (source.startsWith('export { default } from') || source.startsWith('function cov_')) {
    this.callback(null, source, inputMap);
    return;
  }

  const instrumenter = createInstrumenter({ esModules: true, produceSourceMap: true });
  const map = inputMap && typeof inputMap === 'string' ? JSON.parse(inputMap) : inputMap;
  const code = instrumenter.instrumentSync(source, this.resourcePath, map || undefined);
  this.callback(null, code, instrumenter.lastSourceMap());
};
