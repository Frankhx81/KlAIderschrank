// Runs the existing logic tests with an isolated DOM/storage shim.
// Does not replace browser, layout, Safari, or service-worker testing.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../app');
const events = new EventTarget();
class TestCustomEvent extends Event { constructor(type, options = {}) { super(type); this.detail = options.detail; } }
const element = () => ({ append() {}, appendChild(child) { return child; }, classList: { add() {}, remove() {} }, set textContent(value) { this.text = value; if (this.className === 'fail') console.error(value); }, get textContent() { return this.text || ''; } });
const context = vm.createContext({
  console: { ...console, warn() {} }, Response, URL, Blob, Date, setTimeout, clearTimeout, DOMException, AbortController, AbortSignal, CustomEvent: TestCustomEvent,
  navigator: {}, location: { protocol: 'http:' },
  document: { addEventListener: events.addEventListener.bind(events), removeEventListener: events.removeEventListener.bind(events), dispatchEvent: events.dispatchEvent.bind(events), getElementById: () => element(), createElement: element },
  fetch: async input => {
    let target = path.resolve(root, String(input).replace(/^\.\.\//, ''));
    if (fs.statSync(target).isDirectory()) target = path.join(target, 'index.html');
    return new Response(fs.readFileSync(target));
  },
});
context.window = context;
const html = fs.readFileSync(path.join(root, 'tests/test.html'), 'utf8');
for (const match of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
  const src = match[1].match(/src="([^"]+)"/);
  vm.runInContext(src ? fs.readFileSync(path.resolve(root, 'tests', src[1]), 'utf8') : match[2], context);
}
const deadline = Date.now() + 30000;
(async () => {
  while (!context.testResult && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
  console.log(JSON.stringify(context.testResult || { error: 'Test timeout' }));
  process.exitCode = !context.testResult || context.testResult.failed.length ? 1 : 0;
})();
