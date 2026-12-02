import { Link } from 'react-router-dom';
import { useStore } from '../contexts/StoreContext';

const Footer = () => {
  const { store, logoUrl } = useStore();

  const storeName = store?.store_name || 'Bromike Kitchen';
  const phone = store?.phone || '+62 812 3456 7890';
  const email = store?.email || 'hello@bromike.com';
  const address = store?.address || 'Jakarta, Indonesia';

  return (
    <footer className="bg-gray-900 text-gray-300 py-12 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div>
            <div className="flex items-center space-x-2 mb-4">
              {logoUrl ? (
                <img src={logoUrl} alt={storeName} className="w-8 h-8 object-contain rounded" />
              ) : (
                <span className="text-2xl">🍫</span>
              )}
              <span className="text-xl font-bold text-white">{storeName}</span>
            </div>
            <p className="text-sm">{store?.description || 'Premium brownies and cakes made with love and the finest ingredients.'}</p>
          </div>
          <div>
            <h4 className="text-lg font-semibold text-white mb-4">Quick Links</h4>
            <ul className="space-y-2">
              <li><Link to="/products" className="hover:text-white transition-colors">Our Menu</Link></li>
              <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-lg font-semibold text-white mb-4">Support</h4>
            <ul className="space-y-2">
              <li><Link to="/faq" className="hover:text-white transition-colors">FAQ</Link></li>
              <li><Link to="/shipping" className="hover:text-white transition-colors">Shipping Info</Link></li>
              <li><Link to="/returns" className="hover:text-white transition-colors">Returns</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-lg font-semibold text-white mb-4">Contact</h4>
            <ul className="space-y-2 break-words">
              <li>📍 {address}</li>
              <li>📞 {phone}</li>
              <li>✉️ {email}</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-gray-800 pt-8 text-center text-sm">
          <p>&copy; {new Date().getFullYear()} {storeName}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;