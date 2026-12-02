import { Truck, Package, Clock, MapPin } from 'lucide-react';
import Card from '../ui/Card';

const Shipping = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4">Shipping Information</h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          We carefully package and deliver our brownies to keep them fresh and delicious.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 mb-16">
        <Card hover padding="lg">
          <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center mb-4">
            <Truck className="w-7 h-7 text-amber-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Delivery Time</h3>
          <p className="text-gray-600">
            Orders typically arrive within 1–3 business days. Delivery is scheduled after payment is verified.
          </p>
        </Card>
        <Card hover padding="lg">
          <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center mb-4">
            <Package className="w-7 h-7 text-amber-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Safe Packaging</h3>
          <p className="text-gray-600">
            Every order is packed with care to protect your brownies and keep them fresh from our kitchen to your door.
          </p>
        </Card>
        <Card hover padding="lg">
          <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center mb-4">
            <Clock className="w-7 h-7 text-amber-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Order Processing</h3>
          <p className="text-gray-600">
            Orders are processed the same day they are confirmed. You'll receive notifications at every step.
          </p>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <Card padding="lg">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Delivery Zones</h2>
          <p className="text-gray-600 mb-4">
            We currently deliver across Jakarta and surrounding areas. Delivery availability and timeframes may
            vary depending on your location.
          </p>
          <div className="flex items-start space-x-3 text-gray-700">
            <MapPin className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <p>
              <span className="font-semibold">Jakarta, Indonesia</span>
              <br />
              <span className="text-gray-600">Same-region delivery is prioritized after payment verification.</span>
            </p>
          </div>
        </Card>
        <Card padding="lg">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">What to Expect</h2>
          <ul className="space-y-3 text-gray-700">
            <li className="flex items-start space-x-3">
              <span className="w-6 h-6 bg-amber-100 rounded-full flex items-center justify-center text-amber-600 font-bold flex-shrink-0">1</span>
              <span>Place your order and complete payment.</span>
            </li>
            <li className="flex items-start space-x-3">
              <span className="w-6 h-6 bg-amber-100 rounded-full flex items-center justify-center text-amber-600 font-bold flex-shrink-0">2</span>
              <span>Upload your payment proof for verification.</span>
            </li>
            <li className="flex items-start space-x-3">
              <span className="w-6 h-6 bg-amber-100 rounded-full flex items-center justify-center text-amber-600 font-bold flex-shrink-0">3</span>
              <span>We confirm your order and prepare your brownies.</span>
            </li>
            <li className="flex items-start space-x-3">
              <span className="w-6 h-6 bg-amber-100 rounded-full flex items-center justify-center text-amber-600 font-bold flex-shrink-0">4</span>
              <span>Your order is delivered fresh to your doorstep.</span>
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
};

export default Shipping;
