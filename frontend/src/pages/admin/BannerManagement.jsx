import { useState, useEffect } from 'react';
import { bannerService } from '../../services/bannerService';
import { assetUrl } from '../../services/api';
import { Plus, Edit, Trash2, RefreshCw, ExternalLink } from 'lucide-react';
import Card from '../../ui/Card';
import Button from '../../ui/Button';
import Input from '../../ui/Input';
import Modal from '../../ui/Modal';
import Loading from '../../ui/Loading';
import Empty from '../../ui/Empty';
import { ErrorAlert } from '../../ui/Error';
import { SuccessAlert } from '../../ui/Success';

const BannerManagement = () => {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    subtitle: '',
    link: '',
    sort_order: 0,
    is_active: true,
    image: null,
  });

  useEffect(() => {
    fetchBanners();
  }, []);

  const fetchBanners = async () => {
    try {
      setLoading(true);
      const response = await bannerService.getAll();
      setBanners(response.data);
    } catch (err) {
      setError('Failed to load banners');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      subtitle: '',
      link: '',
      sort_order: 0,
      is_active: true,
      image: null,
    });
  };

  const handleInputChange = (e) => {
    const { name, value, files, type, checked } = e.target;
    if (name === 'image') {
      setFormData({ ...formData, image: files[0] });
    } else if (type === 'checkbox') {
      setFormData({ ...formData, is_active: checked });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const data = new FormData();
      data.append('title', formData.title);
      data.append('subtitle', formData.subtitle || '');
      data.append('link', formData.link || '');
      data.append('sort_order', formData.sort_order);
      data.append('is_active', formData.is_active ? 'true' : 'false');
      if (formData.image) {
        data.append('image', formData.image);
      }

      if (editingBanner) {
        await bannerService.update(editingBanner.id, data);
      } else {
        await bannerService.create(data);
      }

      setShowModal(false);
      setEditingBanner(null);
      resetForm();
      setSuccess('Banner saved successfully');
      fetchBanners();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save banner');
    }
  };

  const handleEdit = (banner) => {
    setEditingBanner(banner);
    setFormData({
      title: banner.title || '',
      subtitle: banner.subtitle || '',
      link: banner.link || '',
      sort_order: banner.sort_order || 0,
      is_active: banner.is_active,
      image: null,
    });
    setShowModal(true);
  };

  const handleToggle = async (banner) => {
    try {
      const data = new FormData();
      data.append('title', banner.title || '');
      data.append('subtitle', banner.subtitle || '');
      data.append('link', banner.link || '');
      data.append('sort_order', banner.sort_order || 0);
      data.append('is_active', banner.is_active ? 'false' : 'true');
      await bannerService.update(banner.id, data);
      fetchBanners();
    } catch (err) {
      setError('Failed to update banner status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this banner?')) {
      return;
    }
    try {
      await bannerService.delete(id);
      setSuccess('Banner deleted successfully');
      fetchBanners();
    } catch (err) {
      setError('Failed to delete banner');
    }
  };

  if (loading) {
    return <Loading text="Loading banners..." />;
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Banner Management</h1>
          <p className="text-gray-600">Manage promotional banners shown on the homepage</p>
        </div>
        <div className="flex items-center space-x-3">
          <Button variant="outline" size="sm" onClick={fetchBanners} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={() => {
            setEditingBanner(null);
            resetForm();
            setShowModal(true);
          }}>
            <Plus className="w-4 h-4 mr-2" />
            Add Banner
          </Button>
        </div>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError('')} />}
      {success && <SuccessAlert message={success} onClose={() => setSuccess('')} />}

      {banners.length === 0 ? (
        <Card padding="lg">
          <Empty
            icon="alert"
            title="No banners yet"
            description="Add your first promotional banner."
            action={
              <Button onClick={() => {
                setEditingBanner(null);
                resetForm();
                setShowModal(true);
              }}>
                Add Banner
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {banners.map((banner) => (
            <Card key={banner.id} padding="none" className="overflow-hidden">
              <div className="h-44 bg-gray-100 flex items-center justify-center overflow-hidden">
                {banner.image ? (
                  <img
                    src={assetUrl(banner.image)}
                    alt={banner.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-gray-400">No image</span>
                )}
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">{banner.title || 'Untitled'}</h3>
                  <button
                    onClick={() => handleToggle(banner)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      banner.is_active ? 'bg-amber-600' : 'bg-gray-300'
                    }`}
                    title={banner.is_active ? 'Active - click to deactivate' : 'Inactive - click to activate'}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        banner.is_active ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
                {banner.subtitle && (
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">{banner.subtitle}</p>
                )}
                <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                  <span>Sort order: {banner.sort_order}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      banner.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {banner.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                {banner.link && (
                  <a
                    href={banner.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center text-sm text-amber-600 hover:text-amber-800 mb-4 break-all min-w-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5 mr-1 flex-shrink-0" />
                    <span className="min-w-0">{banner.link}</span>
                  </a>
                )}
                <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100">
                  <Button variant="outline" size="sm" onClick={() => handleEdit(banner)}>
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => handleDelete(banner.id)}>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingBanner ? 'Edit Banner' : 'Add New Banner'}
      >
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <Input
              label="Title"
              type="text"
              name="title"
              required
              value={formData.title}
              onChange={handleInputChange}
              placeholder="e.g., Grand Opening Sale"
            />
            <Input
              label="Subtitle"
              type="text"
              name="subtitle"
              value={formData.subtitle}
              onChange={handleInputChange}
              placeholder="e.g., Up to 50% off special brownies"
            />
            <Input
              label="Link"
              type="text"
              name="link"
              value={formData.link}
              onChange={handleInputChange}
              placeholder="e.g., /products or https://..."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Sort Order"
                type="number"
                name="sort_order"
                min="0"
                value={formData.sort_order}
                onChange={handleInputChange}
                placeholder="0"
              />
              <div className="flex items-end">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="is_active"
                    checked={formData.is_active}
                    onChange={handleInputChange}
                    className="w-4 h-4 text-amber-600 focus:ring-amber-500"
                  />
                  <span className="text-sm font-medium text-gray-700">Active</span>
                </label>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Banner Image
              </label>
              <input
                type="file"
                name="image"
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
              {editingBanner ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default BannerManagement;
