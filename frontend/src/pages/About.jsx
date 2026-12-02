import { Link } from 'react-router-dom';
import Button from '../ui/Button';
import Card from '../ui/Card';

const About = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">About Bromike Kitchen</h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          Every brownie tells a story of passion, quality, and tradition.
        </p>
      </div>

      {/* Story */}
      <div className="grid lg:grid-cols-2 gap-12 items-center mb-16">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Our Story</h2>
          <p className="text-lg text-gray-600 leading-relaxed mb-4">
            Welcome to Bromike Kitchen, where every brownie tells a story of passion, quality, and tradition.
            We specialize in creating artisanal brownies and cakes that bring joy to every occasion.
          </p>
          <p className="text-lg text-gray-600 leading-relaxed mb-8">
            From classic fudge brownies to innovative flavor combinations, our kitchen is dedicated to
            delivering the perfect balance of taste and texture in every creation. Every brownie is crafted
            by hand using only the finest chocolate and natural ingredients.
          </p>
          <Link to="/products">
            <Button variant="secondary" size="lg">
              Explore Our Menu
            </Button>
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:gap-6">
          <Card hover padding="md" className="text-center">
            <div className="text-3xl sm:text-4xl font-bold text-amber-600 mb-2">5+</div>
            <div className="text-gray-500 text-sm sm:text-base">Years Experience</div>
          </Card>
          <Card hover padding="md" className="text-center">
            <div className="text-3xl sm:text-4xl font-bold text-amber-600 mb-2">50+</div>
            <div className="text-gray-500 text-sm sm:text-base">Unique Recipes</div>
          </Card>
          <Card hover padding="md" className="text-center">
            <div className="text-3xl sm:text-4xl font-bold text-amber-600 mb-2">1000+</div>
            <div className="text-gray-500 text-sm sm:text-base">Happy Customers</div>
          </Card>
          <Card hover padding="md" className="text-center">
            <div className="text-3xl sm:text-4xl font-bold text-amber-600 mb-2">24/7</div>
            <div className="text-gray-500 text-sm sm:text-base">Order Online</div>
          </Card>
        </div>
      </div>

      {/* Values */}
      <div>
        <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">What We Stand For</h2>
        <div className="grid md:grid-cols-3 gap-8">
          <Card hover padding="lg">
            <h3 className="text-xl font-bold text-gray-900 mb-3">Quality First</h3>
            <p className="text-gray-600">
              We never compromise on ingredients. Only the finest chocolate and natural ingredients make
              it into our kitchen.
            </p>
          </Card>
          <Card hover padding="lg">
            <h3 className="text-xl font-bold text-gray-900 mb-3">Crafted by Hand</h3>
            <p className="text-gray-600">
              Every brownie is baked with care by experienced pastry chefs who pour their passion into
              each batch.
            </p>
          </Card>
          <Card hover padding="lg">
            <h3 className="text-xl font-bold text-gray-900 mb-3">Customer Delight</h3>
            <p className="text-gray-600">
              Your happiness is our mission. From order to delivery, we make sure every experience is
              as sweet as our brownies.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default About;
