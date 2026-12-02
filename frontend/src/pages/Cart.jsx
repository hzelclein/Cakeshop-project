import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { paymentService } from '../services/paymentService';
import { orderService } from '../services/orderService';
import { Minus, Plus, Trash2, ShoppingBag, CreditCard, MapPin, Phone } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Empty from '../ui/Empty';
import { ErrorAlert } from '../ui/Error';

const Cart = () => {
  const navigate = useNavigate();
  const { cart, removeFromCart, updateQuantity, clearCart, cartTotal } = useCart();
  const { user, updateProfile } = useAuth();
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPaymentMethods();
  }, []);

  useEffect(() => {
    if (user?.phone) {
      setPhone(user.phone);
    }
    if (user?.address) {
      setAddress(user.address);
    }
  }, [user]);

  const fetchPaymentMethods = async () => {
    try {
      const response = await paymentService.getActive();
      setPaymentMethods(response.data);
      if (response.data.length > 0) {
        setSelectedPaymentMethod(response.data[0].type);
      }
    } catch (err) {
      console.error('Failed to load payment methods:', err);
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      setError('Your cart is empty');
      return;
    }

    if (!selectedPaymentMethod) {
      setError('Please select a payment method');
      return;
    }

    const phoneTrim = phone.trim();
    const addressTrim = address.trim();

    if (!phoneTrim) {
      setError('Please enter your phone number');
      return;
    }

    if (!/^[0-9+()\-\s]{8,20}$/.test(phoneTrim)) {
      setError('Phone must be a valid phone number (8-20 digits)');
      return;
    }

    if (!addressTrim) {
      setError('Please enter your full home address');
      return;
    }

    if (addressTrim.length < 10) {
      setError('Please enter your complete home address (min 10 characters)');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await updateProfile({ phone: phoneTrim, address: addressTrim });

      const orderData = {
        items: cart.map((item) => ({
          product_id: item.product_id,
          variant: item.variant,
          customization: item.customization,
          quantity: item.quantity,
        })),
        payment_method: selectedPaymentMethod,
        phone: phoneTrim,
        address: addressTrim,
      };

      const response = await orderService.create(orderData);
      clearCart();
      navigate(`/order/${response.data.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const getPaymentMethodName = (type) => {
    switch (type) {
      case 'cod':
        return 'Cash on Delivery';
      case 'transfer':
        return 'Bank Transfer';
      case 'qris':
        return 'QRIS';
      default:
        return type;
    }
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Shopping Cart</h1>
          <Card padding="lg">
            <Empty
              icon="package"
              title="Your cart is empty"
              description="Looks like you haven't added any items yet."
              action={
                <Link to="/products">
                  <Button>Continue Shopping</Button>
                </Link>
              }
            />
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Shopping Cart</h1>

        {error && <ErrorAlert message={error} onClose={() => setError('')} />}

        <Card padding="lg" className="mb-8">
          <div className="flex items-center space-x-2 mb-4">
            <MapPin className="w-5 h-5 text-amber-600" />
            <h2 className="text-xl font-bold text-gray-900">Shipping Information</h2>
            <span className="text-sm text-red-500">* Required before checkout</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Home Address
              </label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                rows="3"
                placeholder="e.g. Jl. Merdeka No. 12, RT 01/RW 02, Kec. Coblong, Kota Bandung, Jawa Barat 40132"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm"
              />
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {cart.map((item, index) => (
              <Card key={index} padding="md">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0 pr-3">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1 break-words">
                      {item.product_name}
                    </h3>
                    {item.variant && (
                      <p className="text-sm text-gray-600 mb-1 break-words">Variant: {item.variant}</p>
                    )}
                    {item.customization && item.customization.length > 0 && (
                      <p className="text-sm text-gray-600 mb-2 break-words">
                        Customizations: {item.customization.join(', ')}
                      </p>
                    )}
                    <p className="text-lg font-bold text-amber-600">
                      {formatPrice(item.unit_price)}
                      {item.unit_original_price && (
                        <>
                          <span className="ml-2 text-sm text-gray-400 line-through">{formatPrice(item.unit_original_price)}</span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 sm:space-x-4 flex-shrink-0">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => updateQuantity(index, Math.max(1, item.quantity - 1))}
                        className="w-8 h-8 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 flex items-center justify-center transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="text-gray-900 w-8 text-center font-medium">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(index, item.quantity + 1)}
                        className="w-8 h-8 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 flex items-center justify-center transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      onClick={() => removeFromCart(index)}
                      className="text-red-600 hover:text-red-800 transition-colors"
                      title="Remove item"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-gray-200 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm text-gray-600">Subtotal</span>
                  <span className="text-lg font-bold text-gray-900">
                    {formatPrice(item.unit_price * item.quantity)}
                  </span>
                </div>
              </Card>
            ))}
          </div>

          <div className="lg:col-span-1">
            <Card padding="lg" className="sticky top-4">
              <div className="flex items-center space-x-2 mb-6">
                <ShoppingBag className="w-5 h-5 text-amber-600" />
                <h2 className="text-xl font-bold text-gray-900">Order Summary</h2>
              </div>
              
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-medium">{formatPrice(cartTotal)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Shipping</span>
                  <span className="text-sm">Calculated at checkout</span>
                </div>
                <div className="border-t border-gray-200 pt-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-base sm:text-lg font-bold text-gray-900">
                    <span>Total</span>
                    <span>{formatPrice(cartTotal)}</span>
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Payment Method
                </label>
                <div className="space-y-2">
                  {paymentMethods.map((method) => (
                    <label
                      key={method.id}
                      className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                        selectedPaymentMethod === method.type
                          ? 'border-amber-600 bg-amber-50'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment_method"
                        value={method.type}
                        checked={selectedPaymentMethod === method.type}
                        onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                        className="mr-3 text-amber-600 focus:ring-amber-500"
                      />
                      <CreditCard className="w-4 h-4 text-gray-500 mr-2" />
                      <span className="text-gray-900">{getPaymentMethodName(method.type)}</span>
                    </label>
                  ))}
                </div>
              </div>

              <Button size="lg" className="w-full" onClick={handleCheckout} loading={loading}>
                Proceed to Checkout
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
