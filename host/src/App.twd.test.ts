import { twd, userEvent, screenDom, within } from 'twd-js';
import { describe, it, beforeEach } from 'twd-js/runner';
import { instanceId, reset } from '@poc/bus';

/**
 * The suite of the composed page: only what no remote can test alone.
 *
 * Every remote already has its own suite. Here we check that they load, that
 * they share one store and that one failing team does not take down the others.
 */
const teams = ['modern', 'legacy', 'vue'];

const mockGreeting = (team: string) =>
  twd.mockRequest(`${team}Greeting`, {
    method: 'GET',
    url: `/api/${team}/greeting`,
    response: { message: `hello from ${team}` },
    status: 200,
  });

// The bar of the host and the card of each remote, by accessible name.
const regions = ['Shared store', 'Modern React', 'Legacy React', 'Vue'];
const findRegion = async (name: string) =>
  within(await screenDom.findByRole('region', { name }));

describe('Host page', () => {
  beforeEach(async () => {
    twd.clearRequestMockRules();
    reset('test setup');
    for (const team of teams) await mockGreeting(team);
  });

  it('puts React 19, React 17 and Vue 3 on one page', async () => {
    await twd.visit('/');

    twd.should(await screenDom.findByText(/^react\s19\./), 'be.visible');
    twd.should(await screenDom.findByText(/^react\s17\./), 'be.visible');
    twd.should(await screenDom.findByText(/^vue\s3\./), 'be.visible');
  });

  it('gives every remote the same store instance', async () => {
    await twd.visit('/');

    // The host and the three remotes print the id of the store they imported.
    for (const name of regions) {
      twd.should(await (await findRegion(name)).findByText(instanceId), 'be.visible');
    }
  });

  it('updates every framework from one click in Vue', async () => {
    await twd.visit('/');
    for (const name of regions) {
      await (await findRegion(name)).findByText('0', { selector: 'output' });
    }

    const vue = await findRegion('Vue');
    await userEvent.click(await vue.findByRole('button', { name: '+1' }));

    for (const name of regions) {
      await (await findRegion(name)).findByText('1', { selector: 'output' });
    }
  });

  it('keeps the other remotes working when one API fails', async () => {
    await twd.mockRequest('legacyGreeting', {
      method: 'GET',
      url: '/api/legacy/greeting',
      response: { error: 'Internal server error' },
      status: 500,
    });
    await twd.visit('/');

    twd.should(await screenDom.findByText('hello from modern'), 'be.visible');
    twd.should(await screenDom.findByText('hello from vue'), 'be.visible');
    twd.should(await screenDom.findByText('api offline'), 'be.visible');
  });
});
