import { RefreshCcw, ShieldCheck, AlertTriangle } from 'lucide-react';
import Card from '../ui/Card';

const Returns = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4">Returns &amp; Refunds</h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          We want you to be completely satisfied with your Bromike Kitchen order.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 mb-16">
        <Card hover padding="lg">
          <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center mb-4">
            <RefreshCcw className="w-7 h-7 text-amber-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Replacement or Refund</h3>
          <p className="text-gray-600">
            For damaged items delivered in a non-edible condition, we'll arrange a replacement or refund.
          </p>
        </Card>
        <Card hover padding="lg">
          <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center mb-4">
            <ShieldCheck className="w-7 h-7 text-amber-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Quality Guarantee</h3>
          <p className="text-gray-600">
            If something isn't right with your order, tell us within 2 days of delivery and we'll make it right.
          </p>
        </Card>
        <Card hover padding="lg">
          <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center mb-4">
            <AlertTriangle className="w-7 h-7 text-amber-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Perishable Goods</h3>
          <p className="text-gray-600">
            Food products are perishable, so returns are limited to damaged or incorrect deliveries only.
          </p>
        </Card>
      </div>

      <Card padding="lg">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">How to Request a Return</h2>
        <ol className="space-y-3 text-gray-700 list-decimal list-inside">
          <li>Contact us within <span className="font-semibold">2 days</span> of receiving your order.</li>
          <li>Provide your order number and a photo of the damaged or incorrect item.</li>
          <li>We'll review your request and confirm the resolution (replacement or refund).</li>
          <li>Replacement is shipped once confirmed; refunds are processed back to your payment method.</li>
        </ol>
        <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800">
          <strong>Note:</strong> For hygiene and safety, we cannot accept returns of perishable items that have been opened or partially consumed.
        </div>
      </Card>
    </div>
  );
};

export default Returns;
