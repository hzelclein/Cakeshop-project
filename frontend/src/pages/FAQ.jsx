import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const faqs = [
  {
    q: 'How do I place an order?',
    a: 'Browse our menu, add your favorite brownies to the cart, then proceed to checkout where you fill in your shipping details and choose your payment method.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept digital bank transfer and QRIS. After placing an order, you will receive the payment details and can upload your payment proof to confirm.',
  },
  {
    q: 'How long does delivery take?',
    a: 'Delivery times depend on your location, typically 1–3 days within the city. We confirm the schedule after your payment is verified.',
  },
  {
    q: 'Can I customize my order?',
    a: 'Yes! Many of our brownies allow customization such as less sugar. You can also add notes with your order for special requests.',
  },
  {
    q: 'What is your return policy?',
    a: 'Because our products are perishable, we only accept returns or replacements for damaged items delivered in a non-edible condition. Please reach out within 2 days of delivery.',
  },
  {
    q: 'How do I track my order?',
    a: 'You can check the status of your order anytime from your order history or via the notifications we send as your order progresses.',
  },
];

const FAQ = () => {
  const [open, setOpen] = useState(null);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4">Frequently Asked Questions</h1>
        <p className="text-xl text-gray-600">Everything you need to know about ordering from Bromike Kitchen.</p>
      </div>

      <div className="space-y-4">
        {faqs.map((item, i) => (
          <div key={i} className="border border-gray-200 rounded-lg bg-white overflow-hidden">
            <button
              onClick={() => setOpen(open === i ? null : i)}
              className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-gray-50 transition-colors"
            >
              <span className="font-semibold text-gray-900">{item.q}</span>
              <ChevronDown
                className={`w-5 h-5 text-gray-500 transition-transform ${open === i ? 'rotate-180' : ''}`}
              />
            </button>
            {open === i && (
              <div className="px-6 pb-5 text-gray-600 leading-relaxed">{item.a}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default FAQ;
