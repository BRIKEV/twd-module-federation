import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { addToCart, formatPrice, getCart, subscribeCart } from '@poc/bus';
import './shop.css';

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
}

type Status = 'loading' | 'ready' | 'error';
type SortKey = 'name' | 'price';

/**
 * The products team: a table that you can filter and sort. It only knows how
 * to add a product to the shared cart, not who shows the cart or checks it out.
 */
export default function Products() {
  const cart = useSyncExternalStore(subscribeCart, getCart);
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'name', desc: false });

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const res = await fetch('/api/modern/products');
      if (!res.ok) throw new Error(`Products answered ${res.status}`);
      setProducts(await res.json());
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const text = search.trim().toLowerCase();
  const visible = products
    .filter((p) => `${p.name} ${p.category}`.toLowerCase().includes(text))
    .sort((a, b) => {
      const order = sort.key === 'price' ? a.price - b.price : a.name.localeCompare(b.name);
      return sort.desc ? -order : order;
    });

  const header = (key: SortKey, label: string) => (
    <th
      scope="col"
      className={key === 'price' ? 'shop-products__number' : undefined}
      aria-sort={sort.key !== key ? 'none' : sort.desc ? 'descending' : 'ascending'}
    >
      <button
        type="button"
        className="shop-products__sort"
        onClick={() => setSort({ key, desc: sort.key === key && !sort.desc })}
      >
        {label}
        <span aria-hidden="true">{sort.key !== key ? '↕' : sort.desc ? '↓' : '↑'}</span>
      </button>
    </th>
  );

  return (
    <section className="shop-products" aria-label="Products">
      <header className="shop-products__head">
        <h2>Products</h2>
        <input
          type="search"
          aria-label="Search products"
          placeholder="Search by name or category"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </header>

      {status === 'loading' && <p className="shop-products__note">Loading products…</p>}

      {status === 'error' && (
        <div role="alert" className="shop-products__error">
          <p>The products could not be loaded.</p>
          <button type="button" onClick={() => void load()}>
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && visible.length === 0 && (
        <p className="shop-products__note">
          {products.length === 0 ? 'There are no products yet.' : `No products match “${search}”.`}
        </p>
      )}

      {status === 'ready' && visible.length > 0 && (
        <div className="shop-products__scroll">
          <table>
            <thead>
              <tr>
                {header('name', 'Product')}
                {header('price', 'Price')}
                <th scope="col">Stock</th>
                <th scope="col">
                  <span className="shop-products__hidden">Cart</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((product) => {
                const inCart = cart.lines.find((line) => line.id === product.id)?.quantity ?? 0;
                const left = product.stock - inCart;
                return (
                  <tr key={product.id}>
                    <th scope="row">
                      {product.name}
                      <small>{product.category}</small>
                    </th>
                    <td className="shop-products__number">{formatPrice(product.price)}</td>
                    <td>{left > 0 ? `${left} left` : 'Sold out'}</td>
                    <td className="shop-products__action">
                      <button
                        type="button"
                        aria-label={`Add ${product.name}`}
                        disabled={left <= 0}
                        onClick={() => addToCart(product)}
                      >
                        {inCart > 0 ? `Add · ${inCart}` : 'Add'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
