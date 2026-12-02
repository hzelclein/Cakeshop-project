import Navbar from './Navbar';
import Footer from './Footer';

const MainLayout = ({ children, fullWidth = false }) => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <div className="flex-1">
        {fullWidth ? (
          <main>{children}</main>
        ) : (
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </main>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default MainLayout;
