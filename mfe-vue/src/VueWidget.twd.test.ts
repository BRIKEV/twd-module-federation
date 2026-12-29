import { twd, userEvent, screenDom } from 'twd-js';
import { describe, it, beforeEach } from 'twd-js/runner';
import { reset } from '@poc/bus';
import greeting from './mocks/greeting.json';

/**
 * This suite belongs to the Vue team and runs on :3003 only.
 *
 * Line for line the same shape as the two React suites: TWD queries the DOM, so
 * it neither knows nor cares that this component is Vue.
 */

/**
 * Waits for the counter to *reach* a value. The counter is an `<output>`, so
 * the selector is a semantic element and no other digit on the card matches.
 */
const counterReaches = (value: string) =>
  screenDom.findByText(value, { selector: 'output' });

describe('Vue microfrontend', () => {
  beforeEach(async () => {
    twd.clearRequestMockRules();
    // The store is a module, so it outlives the component. Reset it by hand.
    reset('test setup');
    await twd.mockRequest('vueGreeting', {
      method: 'GET',
      url: '/api/vue/greeting',
      response: greeting,
      status: 200,
    });
  });

  it('renders on Vue 3', async () => {
    await twd.visit('/');

    twd.should(await screenDom.findByText(/^vue\s3\./), 'be.visible');
    // The counter is exposed to assistive tech as a live region.
    twd.should(await screenDom.findByRole('status'), 'be.visible');
  });

  it('increments the shared counter', async () => {
    await twd.visit('/');
    await counterReaches('0');

    await userEvent.click(await screenDom.findByRole('button', { name: '+1' }));

    await counterReaches('1');
    twd.should(await screenDom.findByText('Vue', { selector: 'dd' }), 'be.visible');
  });

  it('renders the greeting from its own API', async () => {
    await twd.visit('/');

    await twd.waitForRequest('vueGreeting');
    twd.should(await screenDom.findByText('hello from the vue mock'), 'be.visible');
  });

  it('falls back when its API fails', async () => {
    await twd.visit('/');
    await screenDom.findByText('hello from the vue mock');

    // The same alias replaces the rule, so the next call gets the error.
    await twd.mockRequest('vueGreeting', {
      method: 'GET',
      url: '/api/vue/greeting',
      response: { error: 'Internal server error' },
      status: 500,
    });
    await userEvent.click(
      await screenDom.findByRole('button', { name: 'Reload greeting' }),
    );

    twd.should(await screenDom.findByText('api offline'), 'be.visible');
  });
});
