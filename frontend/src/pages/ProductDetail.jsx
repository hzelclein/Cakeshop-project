import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { productService } from '../services/productService';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { assetUrl } from '../services/api';
import { ArrowLeft, Minus, Plus, ShoppingCart } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Loading from '../ui/Loading';
import Error from '../ui/Error';

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [selectedCustomizations, setSelectedCustomizations] = useState([]);

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await productService.getById(id);
      setProduct(response.data);
      if (response.data.variants && response.data.variants.length > 0) {
        setSelectedVariant(response.data.variants[0]);
      }
    } catch (err) {
      setError('Failed to load product');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCustomizationToggle = (customization) => {
    setSelectedCustomizations((prev) =>
      prev.includes(customization)
        ? prev.filter((c) => c !== customization)
        : [...prev, customization]
    );
  };

  const handleAddToCart = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    addToCart(product, selectedVariant, selectedCustomizations, quantity);
    navigate('/cart');
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  if (loading) {
    return <Loading text="Loading product..." />;
  }

  if (error || !product) {
    return <Error message={error || 'Product not found'} onRetry={fetchProduct} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          to="/products"
          className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6 font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Products
        </Link>

        <Card padding="none">
          <div className="md:flex">
            <div className="md:w-1/2">
              <div className="aspect-square w-full md:h-full md:aspect-auto bg-gray-100 flex items-center justify-center overflow-hidden">
                {product.photo ? (
                  <img
                    src={assetUrl(product.photo)}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-9xl">�</span>
                )}
              </div>
            </div>
            <div className="md:w-1/2 p-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{product.name}</h1>
              {user ? (
                <div className="mb-4">
                  {product.discount_percent > 0 ? (
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="text-xl sm:text-2xl font-bold text-amber-600">{formatPrice(product.discounted_price)}</span>
                      <span className="text-sm text-gray-400 line-through">{formatPrice(product.price)}</span>
                      <span className="text-xs font-semibold text-red-500">-{product.discount_percent}%</span>
                    </div>
                  ) : (
                    <p className="text-xl sm:text-2xl font-bold text-amber-600">{formatPrice(product.price)}</p>
                  )}
                </div>
              ) : (
                <p className="text-lg text-amber-600 italic mb-4">Login to see price</p>
              )}
              <p className="text-gray-600 mb-6 leading-relaxed">{product.description}</p>

              {product.variants && product.variants.length > 0 && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Variant
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((variant) => (
                      <button
                        key={variant}
                        onClick={() => setSelectedVariant(variant)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          selectedVariant === variant
                            ? 'bg-amber-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {variant}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.customizations && product.customizations.length > 0 && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Customizations
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.customizations.map((customization) => (
                      <button
                        key={customization}
                        onClick={() => handleCustomizationToggle(customization)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          selectedCustomizations.includes(customization)
                            ? 'bg-amber-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {customization}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Quantity
                </label>
                <div className="flex items-center space-x-4">
                  <button
                    type="button"
                    aria-label="Kurangi jumlah"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-10 h-10 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 flex items-center justify-center transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="text-xl font-medium text-gray-900 w-12 text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Tambah jumlah"
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-10 h-10 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <Button size="lg" className="w-full" onClick={handleAddToCart}>
                <ShoppingCart className="w-5 h-5 mr-2" />
                Add to Cart
              </Button>

              {user && (
                <div className="mt-4 text-sm text-gray-600">
                  <p className="font-medium">Total: {formatPrice((product.discounted_price ?? product.price) * quantity)}</p>
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default ProductDetail;
