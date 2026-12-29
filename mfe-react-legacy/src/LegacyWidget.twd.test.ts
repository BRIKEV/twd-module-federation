import { twd, userEvent, screenDom } from 'twd-js';
import { describe, it, beforeEach } from 'twd-js/runner';
import { reset } from '@poc/bus';
import greeting from './mocks/greeting.json';

/**
 * This suite belongs to the legacy team and runs on :3002 only.
 *
 * There is nothing React-17-specific in here. TWD queries the real
 * accessibility tree, so the same test API works against a class component on
 * React 17 and a hooks component on React 19.
 */

/**
 * Waits for the counter to *reach* a value. The counter is an `<output>`, so
 * the selector is a semantic element and no other digit on the card matches.
 */
const counterReaches = (value: string) =>
  screenDom.findByText(value, { selector: 'output' });

describe('Legacy React microfrontend', () => {
  beforeEach(async () => {
    twd.clearRequestMockRules();
    // The store is a module, so it outlives the component. Reset it by hand.
    reset('test setup');
    await twd.mockRequest('legacyGreeting', {
      method: 'GET',
      url: '/api/legacy/greeting',
      response: greeting,
      status: 200,
    });
  });

  it('renders on React 17', async () => {
    await twd.visit('/');

    twd.should(await screenDom.findByText(/^react\s17\./), 'be.visible');
    // The counter is exposed to assistive tech as a live region.
    twd.should(await screenDom.findByRole('status'), 'be.visible');
  });

  it('increments the shared counter', async () => {
    await twd.visit('/');
    await counterReaches('0');

    await userEvent.click(await screenDom.findByRole('button', { name: '+1' }));

    await counterReaches('1');
    twd.should(await screenDom.findByText('Legacy React', { selector: 'dd' }), 'be.visible');
  });

  it('renders the greeting from its own API', async () => {
    await twd.visit('/');

    await twd.waitForRequest('legacyGreeting');
    twd.should(await screenDom.findByText('hello from the legacy mock'), 'be.visible');
  });

  it('falls back when its API fails', async () => {
    await twd.visit('/');
    await screenDom.findByText('hello from the legacy mock');

    // The same alias replaces the rule, so the next call gets the error.
    await twd.mockRequest('legacyGreeting', {
      method: 'GET',
      url: '/api/legacy/greeting',
      response: { error: 'Internal server error' },
      status: 500,
    });
    await userEvent.click(
      await screenDom.findByRole('button', { name: 'Reload greeting' }),
    );

    twd.should(await screenDom.findByText('api offline'), 'be.visible');
  });
});
