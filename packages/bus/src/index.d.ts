export interface BusSnapshot {
  count: number;
  lastSource: string;
}

/** Random per module instance — use it to prove the singleton is real. */
export declare const instanceId: string;

export declare function getState(): BusSnapshot;

export declare function increment(source: string, by?: number): void;

export declare function reset(source: string): void;

/** Fires immediately with the current snapshot. Returns an unsubscribe fn. */
export declare function subscribe(listener: (snapshot: BusSnapshot) => void): () => void;

/** Prices are in cents. */
export interface CartLine {
  id: string;
  name: string;
  price: number;
  /** Units available. The quantity never goes over it. */
  stock: number;
  quantity: number;
}

export interface CartSnapshot {
  lines: CartLine[];
  /** Id of the last order placed in this session, or null. */
  lastOrderId: string | null;
}

export declare function getCart(): CartSnapshot;

/** Fires immediately with the current cart. Returns an unsubscribe fn. */
export declare function subscribeCart(listener: (cart: CartSnapshot) => void): () => void;

/** Adds one unit of a product. */
export declare function addToCart(product: Omit<CartLine, 'quantity'>): void;

/** A quantity of 0 removes the line. */
export declare function setQuantity(id: string, quantity: number): void;

/** Empties the cart and announces the new order. */
export declare function orderPlaced(orderId: string): void;

export declare function resetCart(): void;

export declare function cartTotal(cart: CartSnapshot): number;

export declare function cartCount(cart: CartSnapshot): number;

export declare function formatPrice(cents: number): string;
