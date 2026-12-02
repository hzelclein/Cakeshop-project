import { useState, useEffect } from 'react';
import { productService } from '../../services/productService';
import { assetUrl } from '../../services/api';
import { Plus, Edit, Trash2, Search, X, RefreshCw, Download } from 'lucide-react';
import Card from '../../ui/Card';
import Button from '../../ui/Button';
import Input from '../../ui/Input';
import Modal from '../../ui/Modal';
import Loading from '../../ui/Loading';
import Empty from '../../ui/Empty';
import { ErrorAlert } from '../../ui/Error';

const ProductManagement = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    category: 'lainnya',
    description: '',
    price: '',
    discount_percent: '',
    variants: '',
    customizations: '',
    photo: null,
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await productService.getAllAdmin();
      setProducts(response.data);
    } catch (err) {
      setError('Failed to load products');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'photo') {
      setFormData({ ...formData, photo: files[0] });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const data = new FormData();
      data.append('name', formData.name);
      data.append('category', formData.category || 'lainnya');
      data.append('description', formData.description);
      data.append('price', formData.price);
      if (formData.discount_percent !== undefined && formData.discount_percent !== '') {
        data.append('discount_percent', formData.discount_percent);
      }
      if (formData.variants) {
        data.append('variants', JSON.stringify(formData.variants.split(',').map(v => v.trim())));
      }
      if (formData.customizations) {
        data.append('customizations', JSON.stringify(formData.customizations.split(',').map(c => c.trim())));
      }
      if (formData.photo) {
        data.append('photo', formData.photo);
      }

      if (editingProduct) {
        await productService.update(editingProduct.id, data);
      } else {
        await productService.create(data);
      }

      setShowModal(false);
      setEditingProduct(null);
      setFormData({
        name: '',
        category: 'lainnya',
        description: '',
        price: '',
        discount_percent: '',
        variants: '',
        customizations: '',
        photo: null,
      });
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product');
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      category: product.category || 'lainnya',
      description: product.description || '',
      price: product.price,
      discount_percent: product.discount_percent || '',
      variants: product.variants ? product.variants.join(', ') : '',
      customizations: product.customizations ? product.customizations.join(', ') : '',
      photo: null,
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) {
      return;
    }

    try {
      await productService.delete(id);
      fetchProducts();
    } catch (err) {
      setError('Failed to delete product');
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const formatCategory = (category) => {
    if (!category) return 'Lainnya';
    return category.charAt(0).toUpperCase() + category.slice(1);
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return <Loading text="Loading products..." />;
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Product Management</h1>
          <p className="text-gray-600">Manage your product inventory</p>
        </div>
        <div className="flex items-center space-x-3">
          <Button variant="outline" size="sm" onClick={fetchProducts} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={() => {
            setEditingProduct(null);
            setFormData({
              name: '',
              category: 'lainnya',
              description: '',
              price: '',
              discount_percent: '',
              variants: '',
              customizations: '',
              photo: null,
            });
            setShowModal(true);
          }}>
            <Plus className="w-4 h-4 mr-2" />
            Add Product
          </Button>
        </div>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError('')} />}

      {products.length === 0 ? (
        <Card padding="lg">
          <Empty
            icon="package"
            title="No products found"
            description="Start by adding your first product."
            action={
              <Button onClick={() => {
                setEditingProduct(null);
                setFormData({
                  name: '',
                  description: '',
                  price: '',
                  variants: '',
                  customizations: '',
                  photo: null,
                });
                setShowModal(true);
              }}>
                Add Product
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <Card padding="md" className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </Card>

          <Card padding="none">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Variants
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-12 w-12">
                            {product.photo ? (
                              <img
                                className="h-12 w-12 rounded-lg object-cover"
                                src={assetUrl(product.photo)}
                                alt={product.name}
                              />
                            ) : (
                              <div className="h-12 w-12 rounded-lg bg-gray-200 flex items-center justify-center">
                                🍫
                              </div>
                            )}
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{product.name}</div>
                            <div className="text-sm text-gray-500 truncate max-w-xs">
                              {product.description}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                          {formatCategory(product.category)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {product.discount_percent > 0 ? (
                          <div>
                            <div className="text-sm font-semibold text-amber-600">
                              {formatPrice(product.discounted_price)}
                            </div>
                            <div className="text-xs text-gray-400 line-through">
                              {formatPrice(product.price)}
                            </div>
                            <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-red-100 text-red-600">
                              -{product.discount_percent}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm font-semibold text-amber-600">
                            {formatPrice(product.price)}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {product.variants?.join(', ') || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleEdit(product)}
                          className="text-amber-600 hover:text-amber-800 mr-4 transition-colors"
                          title="Edit"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="text-red-600 hover:text-red-800 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingProduct ? 'Edit Product' : 'Add New Product'}
      >
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <Input
              label="Name"
              type="text"
              name="name"
              required
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Product name"
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              >
                <option value="brownies">Brownies</option>
                <option value="cake">Cake</option>
                <option value="hampers">Hampers</option>
                <option value="lainnya">Lainnya</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows="3"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                placeholder="Product description"
              />
            </div>
            <Input
              label="Price"
              type="number"
              name="price"
              required
              min="0"
              value={formData.price}
              onChange={handleInputChange}
              placeholder="0"
            />
            <Input
              label="Discount (%)"
              type="number"
              name="discount_percent"
              min="0"
              max="100"
              value={formData.discount_percent}
              onChange={handleInputChange}
              placeholder="0"
            />
            <Input
              label="Variants (comma-separated)"
              type="text"
              name="variants"
              value={formData.variants}
              onChange={handleInputChange}
              placeholder="Small, Medium, Large"
            />
            <Input
              label="Customizations (comma-separated)"
              type="text"
              name="customizations"
              value={formData.customizations}
              onChange={handleInputChange}
              placeholder="Less Sugar, No Egg"
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Photo
              </label>
              <input
                type="file"
                name="photo"
                accept="image/*"
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="mt-6 flex justify-end space-x-3">
            <Button type="button" variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editingProduct ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProductManagement;
