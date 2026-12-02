import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';

const Navbar = () => {
  const { user, logout, isAdmin } = useAuth();
  const { cart } = useCart();

  const cartItemsCount = cart.reduce((total, item) => total + item.quantity, 0);

  return (
    <nav className="bg-amber-900 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <Link to="/" className="flex-shrink-0 flex items-center">
              <span className="text-white text-2xl font-bold">� Bromike Kitchen</span>
            </Link>
            <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
              <Link
                to="/products"
                className="border-transparent text-white hover:border-amber-300 hover:text-amber-200 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
              >
                Menu
              </Link>
              {isAdmin && (
                <>
                  <Link
                    to="/admin/products"
                    className="border-transparent text-white hover:border-amber-300 hover:text-amber-200 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                  >
                    Products
                  </Link>
                  <Link
                    to="/admin/orders"
                    className="border-transparent text-white hover:border-amber-300 hover:text-amber-200 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                  >
                    Orders
                  </Link>
                  <Link
                    to="/admin/manual-orders"
                    className="border-transparent text-white hover:border-amber-300 hover:text-amber-200 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                  >
                    Manual Orders
                  </Link>
                  <Link
                    to="/admin/payment-settings"
                    className="border-transparent text-white hover:border-amber-300 hover:text-amber-200 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                  >
                    Payment Settings
                  </Link>
                  <Link
                    to="/admin/payment-proofs"
                    className="border-transparent text-white hover:border-amber-300 hover:text-amber-200 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                  >
                    Payment Proofs
                  </Link>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-4">
            {user ? (
              <>
                <Link
                  to="/cart"
                  className="relative text-white hover:text-amber-200"
                >
                  <span className="text-2xl">�</span>
                  {cartItemsCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {cartItemsCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/order-history"
                  className="text-white hover:text-amber-200 text-sm font-medium"
                >
                  My Orders
                </Link>
                <span className="text-white text-sm">{user.name}</span>
                <button
                  onClick={logout}
                  className="bg-amber-700 hover:bg-amber-800 text-white px-3 py-2 rounded-md text-sm font-medium"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-white hover:text-amber-200 text-sm font-medium"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="bg-amber-700 hover:bg-amber-800 text-white px-3 py-2 rounded-md text-sm font-medium"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
