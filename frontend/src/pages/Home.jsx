import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { productService } from '../services/productService';
import { useAuth } from '../contexts/AuthContext';
import { assetUrl } from '../services/api';
import { Search, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Loading from '../ui/Loading';
import Empty from '../ui/Empty';
import Error from '../ui/Error';

const PAGE_SIZE_OPTIONS = [8, 12, 16, 24];

const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const { user } = useAuth();

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    fetchProducts();
  }, [search, category, minPrice, maxPrice, sort]);

  useEffect(() => {
    setPage(1);
  }, [search, category, minPrice, maxPrice, sort, pageSize]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await productService.getAll({
        search,
        category: category === 'all' ? '' : category,
        min_price: minPrice,
        max_price: maxPrice,
        sort,
      });
      setProducts(response.data);
    } catch (err) {
      setError('Failed to load products');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const totalProducts = products.length;
  const totalPages = Math.max(1, Math.ceil(totalProducts / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const visibleProducts = products.slice(startIndex, startIndex + pageSize);

  const pageNumbers = useMemo(() => {
    const pages = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (safePage > 3) pages.push('start-ellipsis');
      for (let i = Math.max(2, safePage - 1); i <= Math.min(totalPages - 1, safePage + 1); i++) {
        pages.push(i);
      }
      if (safePage < totalPages - 2) pages.push('end-ellipsis');
      pages.push(totalPages);
    }
    return pages;
  }, [safePage, totalPages]);

  const formatPrice = (price) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const formatCategory = (category) => {
    if (!category) return 'Lainnya';
    return category.charAt(0).toUpperCase() + category.slice(1);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Our Menu</h1>
          <p className="text-lg text-gray-600">Discover delicious brownies and cakes for every occasion</p>
        </div>

        <div className="mb-8 bg-white rounded-xl shadow-sm p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search your favorite food..."
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm"
              />
            </div>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select
                aria-label="Filter kategori produk"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm"
              >
                <option value="all">All Categories</option>
                <option value="brownies">Brownies</option>
                <option value="cake">Cake</option>
                <option value="hampers">Hampers</option>
                <option value="lainnya">Lainnya</option>
              </select>
            </div>
            <input
              type="number"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min price"
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm"
            />
            <input
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max price"
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm"
            />
            <select
              aria-label="Urutkan produk"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm"
            >
              <option value="">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A-Z</option>
            </select>
          </div>
        </div>

        {loading ? (
          <Loading text="Loading products..." />
        ) : error ? (
          <Error message={error} onRetry={fetchProducts} />
        ) : products.length === 0 ? (
          <Empty
            title="No products available"
            description="Check back later for our delicious offerings."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {visibleProducts.map((product) => (
              <Card key={product.id} hover padding="none" className="overflow-hidden">
                <div className="aspect-square w-full bg-gray-100 flex items-center justify-center overflow-hidden">
                  {product.photo ? (
                    <img
                      src={assetUrl(product.photo)}
                      alt={product.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <span className="text-6xl">�</span>
                  )}
                </div>
                <div className="p-4">
                  <span className="inline-block px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 mb-2">
                    {formatCategory(product.category)}
                  </span>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{product.name}</h3>
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">{product.description}</p>
                  {user ? (
                    <div className="flex items-center justify-between mb-3">
                      {product.discount_percent > 0 ? (
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <span className="text-lg sm:text-xl font-bold text-amber-600">{formatPrice(product.discounted_price)}</span>
                          <span className="text-sm text-gray-400 line-through">{formatPrice(product.price)}</span>
                          <span className="text-xs font-semibold text-red-500">-{product.discount_percent}%</span>
                        </div>
                      ) : (
                        <span className="text-lg sm:text-xl font-bold text-amber-600">{formatPrice(product.price)}</span>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm text-amber-600 italic">Login to see price</span>
                    </div>
                  )}
                  {product.variants && product.variants.length > 0 && (
                    <div className="mb-3">
                      <span className="text-xs text-gray-500">Variants: </span>
                      <span className="text-xs text-gray-700">{product.variants.join(', ')}</span>
                    </div>
                  )}
                  {product.customizations && product.customizations.length > 0 && (
                    <div className="mb-3">
                      <span className="text-xs text-gray-500">Options: </span>
                      <span className="text-xs text-gray-700">{product.customizations.join(', ')}</span>
                    </div>
                  )}
                  <Link to={`/product/${product.id}`}>
                    <Button variant="outline" className="w-full">View Details</Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}

        {!loading && !error && products.length > 0 && (
          <div className="mt-10">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
              <p className="text-sm text-gray-600">
                Menampilkan{' '}
                <span className="font-semibold text-gray-900">{startIndex + 1}</span>
                {' – '}
                <span className="font-semibold text-gray-900">
                  {Math.min(startIndex + pageSize, totalProducts)}
                </span>
                {' dari '}
                <span className="font-semibold text-gray-900">{totalProducts}</span>
                {' produk'}
              </p>

              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Produk per halaman</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="px-3 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm bg-white"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={() => setPage(safePage - 1)}
                disabled={safePage === 1}
                className="inline-flex items-center px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                aria-label="Halaman sebelumnya"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Prev
              </button>

              {pageNumbers.map((item, i) =>
                item === 'start-ellipsis' || item === 'end-ellipsis' ? (
                  <span key={`${item}-${i}`} className="px-2 text-gray-400">…</span>
                ) : (
                  <button
                    key={item}
                    onClick={() => setPage(item)}
                    className={`w-10 h-10 rounded-lg text-sm font-medium transition-colors ${
                      item === safePage
                        ? 'bg-amber-600 text-white shadow-md'
                        : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                    aria-label={`Halaman ${item}`}
                  >
                    {item}
                  </button>
                )
              )}

              <button
                onClick={() => setPage(safePage + 1)}
                disabled={safePage === totalPages}
                className="inline-flex items-center px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                aria-label="Halaman berikutnya"
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
