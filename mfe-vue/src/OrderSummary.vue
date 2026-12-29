<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef } from 'vue';
import { cartCount, cartTotal, formatPrice, getCart, setQuantity, subscribeCart } from '@poc/bus';

/**
 * The summary team: the cart and the past orders, in two tabs. When another
 * team announces an order, it loads the list again and shows it.
 */
interface Order {
  id: string;
  createdAt: string;
  status: 'preparing' | 'shipped' | 'delivered';
  total: number;
}

type Tab = 'cart' | 'orders';
const TABS: Tab[] = ['cart', 'orders'];

const cart = shallowRef(getCart());
const count = computed(() => cartCount(cart.value));
const total = computed(() => formatPrice(cartTotal(cart.value)));

const tab = ref<Tab>('cart');
const tabButtons = ref<HTMLButtonElement[]>([]);

const orders = ref<Order[]>([]);
const status = ref<'loading' | 'ready' | 'error'>('loading');

const date = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(iso));

async function loadOrders() {
  status.value = 'loading';
  try {
    const res = await fetch('/api/vue/orders');
    if (!res.ok) throw new Error(`Orders answered ${res.status}`);
    orders.value = await res.json();
    status.value = 'ready';
  } catch {
    status.value = 'error';
  }
}

// The keyboard pattern of ARIA tabs: arrows move between them.
async function moveTab() {
  tab.value = tab.value === 'cart' ? 'orders' : 'cart';
  await nextTick();
  tabButtons.value[TABS.indexOf(tab.value)]?.focus();
}

let unsubscribe: (() => void) | undefined;

onMounted(() => {
  void loadOrders();
  unsubscribe = subscribeCart((next) => {
    const isNewOrder = next.lastOrderId !== null && next.lastOrderId !== cart.value.lastOrderId;
    cart.value = next;
    if (isNewOrder) {
      tab.value = 'orders';
      void loadOrders();
    }
  });
});

onUnmounted(() => unsubscribe?.());
</script>

<template>
  <section class="shop-summary" aria-label="Your order">
    <div role="tablist" aria-label="Your order" @keydown.left.prevent="moveTab" @keydown.right.prevent="moveTab">
      <button
        v-for="name in TABS"
        :id="`summary-tab-${name}`"
        :key="name"
        ref="tabButtons"
        type="button"
        role="tab"
        :aria-selected="tab === name"
        :aria-controls="`summary-panel-${name}`"
        :tabindex="tab === name ? 0 : -1"
        @click="tab = name"
      >
        {{ name === 'cart' ? `Cart (${count})` : 'Orders' }}
      </button>
    </div>

    <div v-show="tab === 'cart'" id="summary-panel-cart" role="tabpanel" aria-labelledby="summary-tab-cart">
      <p v-if="cart.lines.length === 0" class="shop-summary__note">Your cart is empty.</p>
      <template v-else>
        <ul>
          <li v-for="line in cart.lines" :key="line.id">
            <span class="shop-summary__name">
              {{ line.name }}
              <small>{{ formatPrice(line.price * line.quantity) }}</small>
            </span>
            <span class="shop-summary__quantity">
              <button type="button" :aria-label="`One less ${line.name}`" @click="setQuantity(line.id, line.quantity - 1)">
                −
              </button>
              <output :aria-label="`Quantity of ${line.name}`">{{ line.quantity }}</output>
              <button type="button" :aria-label="`One more ${line.name}`" :disabled="line.quantity >= line.stock" @click="setQuantity(line.id, line.quantity + 1)">
                +
              </button>
            </span>
          </li>
        </ul>
        <p class="shop-summary__total">
          Total <strong>{{ total }}</strong>
        </p>
      </template>
    </div>

    <div v-show="tab === 'orders'" id="summary-panel-orders" role="tabpanel" aria-labelledby="summary-tab-orders">
      <div v-if="status === 'error'" role="alert" class="shop-summary__error">
        <p>The orders could not be loaded.</p>
        <button type="button" @click="loadOrders">Try again</button>
      </div>
      <p v-else-if="status === 'loading'" class="shop-summary__note">Loading orders…</p>
      <p v-else-if="orders.length === 0" class="shop-summary__note">You have no orders yet.</p>
      <ul v-else>
        <li v-for="order in orders" :key="order.id" :class="{ 'is-new': order.id === cart.lastOrderId }">
          <span class="shop-summary__name">
            {{ order.id }}
            <small>{{ date(order.createdAt) }} · {{ order.status }}</small>
          </span>
          <span>{{ formatPrice(order.total) }}</span>
        </li>
      </ul>
    </div>
  </section>
</template>
