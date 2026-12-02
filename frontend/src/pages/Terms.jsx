import { useStore } from '../contexts/StoreContext';

const Terms = () => {
  const { storeName } = useStore();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Terms of Service</h1>
      <div className="space-y-6 text-gray-700 leading-relaxed">
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">1. Introduction</h2>
          <p>
            By accessing or using the {storeName} website, you agree to be bound by these
            Terms of Service. If you do not agree to all the terms, you may not access or
            use our services.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">2. Orders and Payment</h2>
          <p>
            All orders placed through this website are subject to availability and
            confirmation. Payment must be completed according to the selected payment
            method before an order is processed. We reserve the right to cancel any order
            at our discretion.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">3. Pricing</h2>
          <p>
            Prices are listed in the store's currency and may change without prior notice.
            The price applied to your order is the one displayed at the time of checkout.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">4. Returns and Refunds</h2>
          <p>
            Please refer to our shipping and returns pages for information about returns,
            exchanges, and refunds. Certain products may not be eligible for return once
            prepared.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">5. Limitation of Liability</h2>
          <p>
            We are not liable for any indirect, incidental, or consequential damages arising
            from your use of this website or our products, to the maximum extent permitted
            by applicable law.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">6. Changes to These Terms</h2>
          <p>
            We may update these Terms of Service from time to time. Continued use of the
            website after changes are posted constitutes acceptance of the revised terms.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">7. Contact</h2>
          <p>
            If you have any questions about these Terms, please contact us through the
            contact page.
          </p>
        </section>
      </div>
    </div>
  );
};

export default Terms;