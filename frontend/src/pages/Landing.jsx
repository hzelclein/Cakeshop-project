import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star, Clock, Truck, Award, ShoppingBag, ClipboardCheck, PackageCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import { bannerService } from '../services/bannerService';
import { assetUrl } from '../services/api';

const Landing = () => {
  const { user } = useAuth();
  const { store, storeName, logoUrl } = useStore();
  const carouselImages = (store?.carousel_images || []).filter(Boolean);
  const [banners, setBanners] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    bannerService.getPublic()
      .then((res) => setBanners(res.data || []))
      .catch(() => setBanners([]));
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((i) => (i + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [banners.length]);

  useEffect(() => {
    if (carouselImages.length <= 1) return;
    const timer = setInterval(() => {
      setHeroIndex((i) => (i + 1) % carouselImages.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [carouselImages.length]);

  const goHero = (i) => {
    setHeroIndex((i + carouselImages.length) % carouselImages.length);
  };

  const goIndex = (i) => {
    setActiveIndex((i + banners.length) % banners.length);
  };

  return (
    <div className="min-h-screen">
      {/* Hero Carousel */}
      <div className="relative overflow-hidden min-h-screen flex items-center bg-gradient-to-br from-amber-600 via-amber-700 to-amber-800">
        {carouselImages.length > 0 && (
          <div className="absolute inset-0">
            {carouselImages.map((img, i) => (
              <div
                key={img}
                className={`absolute inset-0 transition-opacity duration-1000 ${i === heroIndex ? 'opacity-100' : 'opacity-0'}`}
              >
                <img src={assetUrl(img)} alt="" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/40"></div>
              </div>
            ))}
          </div>
        )}

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32 w-full">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="text-white">
              <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full mb-6">
                <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
                <span className="text-sm font-medium">Premium Quality Since 2019</span>
              </div>

              <h1 className="font-display">
                <span className="block text-5xl md:text-6xl lg:text-7xl font-black tracking-tight leading-tight">
                  BROMIKE
                </span>
                <span className="block text-2xl md:text-3xl lg:text-4xl font-bold tracking-[0.35em] text-amber-200 uppercase mt-2">
                  Kitchen
                </span>
              </h1>

              <p className="text-xl text-amber-100 mb-8 leading-relaxed max-w-xl">
                {store?.description || 'Experience the perfect balance of rich chocolate and premium ingredients. Every brownie tells a story of passion, quality, and tradition.'}
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/products">
                  <Button variant="secondary" size="lg">
                    Explore Menu
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <Link to="/about">
                  <Button variant="secondary" size="lg">
                    Join Our Community
                  </Button>
                </Link>
              </div>

              <div className="mt-12 flex flex-wrap items-center justify-center lg:justify-start gap-4 sm:gap-8">
                <div className="text-center">
                  <div className="text-2xl sm:text-3xl font-bold">{store?.total_years || '5+'}</div>
                  <div className="text-sm text-amber-200">Years</div>
                </div>
                <div className="w-px h-12 bg-amber-400/50"></div>
                <div className="text-center">
                  <div className="text-2xl sm:text-3xl font-bold">50+</div>
                  <div className="text-sm text-amber-200">Recipes</div>
                </div>
                <div className="w-px h-12 bg-amber-400/50"></div>
                <div className="text-center">
                  <div className="text-2xl sm:text-3xl font-bold">1000+</div>
                  <div className="text-sm text-amber-200">Happy Customers</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName}
                  className="w-56 h-56 md:w-72 md:h-72 object-cover rounded-full shadow-2xl ring-4 ring-white/30"
                />
              ) : (
                <div className="text-9xl animate-bounce">🍫</div>
              )}
            </div>
          </div>
        </div>

        {carouselImages.length > 1 && (
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex items-center gap-2 z-10">
            <button
              onClick={() => goHero(heroIndex - 1)}
              className="w-9 h-9 rounded-full bg-white/30 text-white backdrop-blur-sm flex items-center justify-center hover:bg-white/60 transition-colors"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5">
              {carouselImages.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setHeroIndex(i)}
                  className={`h-2 rounded-full transition-all ${i === heroIndex ? 'w-6 bg-white' : 'w-2 bg-white/50'}`}
                  aria-label={`Go to slide ${i + 1}`}
                />
              ))}
            </div>
            <button
              onClick={() => goHero(heroIndex + 1)}
              className="w-9 h-9 rounded-full bg-white/30 text-white backdrop-blur-sm flex items-center justify-center hover:bg-white/60 transition-colors"
              aria-label="Next slide"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {/* Banner Slider */}
      {banners.length > 0 && (
        <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 z-10">
          <div className="relative overflow-hidden rounded-3xl shadow-2xl">
            <div
              className="flex transition-transform duration-700 ease-in-out"
              style={{ transform: `translateX(-${activeIndex * 100}%)` }}
            >
              {banners.map((banner) => {
                const inner = (
                  <div className="relative w-full flex-shrink-0">
                    <div className="md:flex md:items-center min-h-[220px] md:min-h-[280px] bg-gradient-to-br from-amber-700 to-amber-900">
                      {banner.image && (
                        <img
                          src={assetUrl(banner.image)}
                          alt={banner.title || 'Banner'}
                          className="w-full md:w-2/5 h-40 md:h-full object-cover"
                        />
                      )}
                      <div className={`p-8 md:p-12 ${banner.image ? 'md:w-3/5' : 'w-full text-center'}`}>
                        {banner.title && (
                          <h3 className="text-3xl md:text-4xl font-bold text-white mb-3">{banner.title}</h3>
                        )}
                        {banner.subtitle && (
                          <p className="text-lg text-amber-100 mb-4 max-w-xl">{banner.subtitle}</p>
                        )}
                        {banner.link && (
                          <span className="inline-flex items-center text-white font-medium border-2 border-white/60 px-5 py-2 rounded-full hover:bg-white hover:text-amber-700 transition-colors">
                            Lihat Promo <ArrowRight className="w-4 h-4 ml-2" />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
                return banner.link ? (
                  (() => {
                    const ext = /^https?:\/\//i.test(banner.link) || banner.link.startsWith('/');
                    if (ext && !banner.link.startsWith('/')) {
                      return (
                        <a key={banner.id} href={banner.link} target="_blank" rel="noreferrer" className="w-full flex-shrink-0 block">
                          {inner}
                        </a>
                      );
                    }
                    return (
                      <Link key={banner.id} to={banner.link} className="w-full flex-shrink-0 block">
                        {inner}
                      </Link>
                    );
                  })()
                ) : (
                  <div key={banner.id} className="w-full flex-shrink-0">
                    {inner}
                  </div>
                );
              })}
            </div>

            {banners.length > 1 && (
              <div className="absolute bottom-4 right-4 flex items-center gap-2">
                <button
                  onClick={() => goIndex(activeIndex - 1)}
                  className="w-9 h-9 rounded-full bg-white/90 text-amber-700 flex items-center justify-center hover:bg-white shadow"
                  aria-label="Previous banner"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-1.5">
                  {banners.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveIndex(i)}
                      className={`h-2 rounded-full transition-all ${i === activeIndex ? 'w-6 bg-white' : 'w-2 bg-white/60'}`}
                      aria-label={`Go to banner ${i + 1}`}
                    />
                  ))}
                </div>
                <button
                  onClick={() => goIndex(activeIndex + 1)}
                  className="w-9 h-9 rounded-full bg-white/90 text-amber-700 flex items-center justify-center hover:bg-white shadow"
                  aria-label="Next banner"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 mb-4">Why Choose Us?</h2>
          <p className="text-xl text-gray-600">Experience the difference in every bite</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Card hover padding="lg">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-amber-100 rounded-2xl flex items-center justify-center mb-4">
                <Award className="w-8 h-8 text-amber-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Premium Ingredients</h3>
              <p className="text-gray-600">Only the finest chocolate and natural ingredients in every bite.</p>
            </div>
          </Card>
          <Card hover padding="lg">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-amber-100 rounded-2xl flex items-center justify-center mb-4">
                <Clock className="w-8 h-8 text-amber-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Expert Bakers</h3>
              <p className="text-gray-600">Crafted with passion by experienced pastry chefs.</p>
            </div>
          </Card>
          <Card hover padding="lg">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-amber-100 rounded-2xl flex items-center justify-center mb-4">
                <Truck className="w-8 h-8 text-amber-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Fast Delivery</h3>
              <p className="text-gray-600">Fresh from our kitchen to your doorstep.</p>
            </div>
          </Card>
        </div>
      </div>

      {/* About Section */}
      <div className="bg-gray-900 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6">About {storeName}</h2>
              <p className="text-gray-300 text-lg mb-4 leading-relaxed">
                Welcome to {storeName}, where every {store?.tagline ? store.tagline.toLowerCase() : 'brownie tells a story of passion, quality, and tradition'}.
                We specialize in creating artisanal brownies and cakes that bring joy to every occasion.
              </p>
              <p className="text-gray-300 text-lg mb-8 leading-relaxed">
                From classic fudge brownies to innovative flavor combinations, our kitchen is dedicated to 
                delivering the perfect balance of taste and texture in every creation.
              </p>
              <Link to="/products">
                <Button variant="secondary" size="lg">
                  Discover Our Story
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:gap-6">
              <Card className="bg-gray-800 border-gray-700 text-white">
                <div className="text-center">
                  <div className="text-3xl md:text-4xl font-bold text-amber-400 mb-2">5+</div>
                  <div className="text-gray-400">Years Experience</div>
                </div>
              </Card>
              <Card className="bg-gray-800 border-gray-700 text-white">
                <div className="text-center">
                  <div className="text-3xl md:text-4xl font-bold text-amber-400 mb-2">50+</div>
                  <div className="text-gray-400">Unique Recipes</div>
                </div>
              </Card>
              <Card className="bg-gray-800 border-gray-700 text-white">
                <div className="text-center">
                  <div className="text-3xl md:text-4xl font-bold text-amber-400 mb-2">1000+</div>
                  <div className="text-gray-400">Happy Customers</div>
                </div>
              </Card>
              <Card className="bg-gray-800 border-gray-700 text-white">
                <div className="text-center">
                  <div className="text-3xl md:text-4xl font-bold text-amber-400 mb-2">24/7</div>
                  <div className="text-gray-400">Order Online</div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* Popular Products Preview */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 mb-4">Our Signature Brownies</h2>
          <p className="text-xl text-gray-600">Discover our most loved creations</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Card hover padding="none" className="overflow-hidden">
            <div className="h-56 bg-gradient-to-br from-amber-700 to-amber-900 flex items-center justify-center relative">
              <span className="text-8xl">🍫</span>
            </div>
            <div className="p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-2">Classic Fudge Brownie</h3>
              <p className="text-gray-600 mb-4">Rich, dense, and perfectly fudgy - the ultimate chocolate experience.</p>
              <Link to="/products">
                <Button variant="outline" className="w-full">View Details</Button>
              </Link>
            </div>
          </Card>
          <Card hover padding="none" className="overflow-hidden">
            <div className="h-56 bg-gradient-to-br from-amber-600 to-amber-800 flex items-center justify-center relative">
              <span className="text-8xl">🧁</span>
            </div>
            <div className="p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-2">Walnut Brownie</h3>
              <p className="text-gray-600 mb-4">Crunchy walnuts meet our signature fudge for the perfect texture.</p>
              <Link to="/products">
                <Button variant="outline" className="w-full">View Details</Button>
              </Link>
            </div>
          </Card>
          <Card hover padding="none" className="overflow-hidden">
            <div className="h-56 bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center relative">
              <span className="text-8xl">🍰</span>
            </div>
            <div className="p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-2">Cheesecake Brownie</h3>
              <p className="text-gray-600 mb-4">A heavenly combination of creamy cheesecake and rich brownie.</p>
              <Link to="/products">
                <Button variant="outline" className="w-full">View Details</Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-amber-600 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6">
            {user ? 'Ready to Order?' : 'Ready to Taste the Difference?'}
          </h2>
          <p className="text-amber-100 text-xl mb-10 max-w-2xl mx-auto leading-relaxed">
            {user
              ? 'Pilih brownies favoritmu, lengkapi data pengiriman, dan pesananmu akan segera diproses.'
              : 'Join thousands of satisfied customers who have made Bromike Kitchen their go-to for premium brownies.'}
          </p>

          {user ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto mb-12">
                {[
                  { icon: ShoppingBag, title: 'Pilih Menu', desc: 'Jelajahi brownies dan pilih favoritmu' },
                  { icon: ClipboardCheck, title: 'Isi Data Pengiriman', desc: 'Lengkapi alamat & nomor HP saat checkout' },
                  { icon: PackageCheck, title: 'Pesanan Diproses', desc: 'Kami siapkan dan antar pesananmu' },
                ].map((step, i) => (
                  <div key={i} className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 text-left">
                    <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mb-4">
                      <step.icon className="w-6 h-6 text-amber-600" />
                    </div>
                    <h3 className="text-white font-bold mb-1">{i + 1}. {step.title}</h3>
                    <p className="text-amber-100 text-sm">{step.desc}</p>
                  </div>
                ))}
              </div>
              <Link to="/products">
                <Button variant="secondary" size="xl">
                  Mulai Pesan Sekarang
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            </>
          ) : (
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register">
                <Button variant="secondary" size="xl">
                  Create Account
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="xl" className="border-white text-white hover:bg-white/10">
                  Sign In
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Landing;
