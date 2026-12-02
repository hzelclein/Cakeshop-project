import { useStore } from '../contexts/StoreContext';

const Privacy = () => {
  const { storeName } = useStore();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Privacy Policy</h1>
      <div className="space-y-6 text-gray-700 leading-relaxed">
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">1. Information We Collect</h2>
          <p>
            We collect personal information you provide to us, including your name, email
            address, phone number, and delivery address when you register an account or
            place an order on {storeName}.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">2. How We Use Your Information</h2>
          <p>
            Your information is used to process and deliver your orders, communicate with
            you about your purchases, provide customer support, and improve our services.
            We do not sell your personal information to third parties.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">3. Data Security</h2>
          <p>
            We take reasonable measures to protect your personal information from
            unauthorized access, alteration, or disclosure. Passwords are stored using
            secure encryption.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">4. Payment Information</h2>
          <p>
            Payment details are processed through secure channels. We do not store your
            full payment card details on our servers unless required for order processing.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">5. Your Rights</h2>
          <p>
            You may request access to, correction of, or deletion of your personal
            information by contacting us. You may also close your account at any time.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">6. Contact</h2>
          <p>
            If you have any questions about this Privacy Policy, please contact us through
            the contact page.
          </p>
        </section>
      </div>
    </div>
  );
};

export default Privacy;