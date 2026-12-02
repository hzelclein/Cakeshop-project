import { useState, useEffect } from 'react';
import { storeService } from '../../services/storeService';
import { assetUrl } from '../../services/api';
import { Store, Phone, Mail, MapPin, Clock, Tag, FileText, RefreshCw, Save, Image as ImageIcon, X, Plus } from 'lucide-react';
import Card from '../../ui/Card';
import Button from '../../ui/Button';
import Input from '../../ui/Input';
import Loading from '../../ui/Loading';
import { ErrorAlert } from '../../ui/Error';
import { SuccessAlert } from '../../ui/Success';

const StoreSettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    store_name: '',
    tagline: '',
    description: '',
    phone: '',
    email: '',
    address: '',
    business_hours: '',
    logo_image: null,
  });
  const [currentLogo, setCurrentLogo] = useState(null);
  const [carouselImages, setCarouselImages] = useState([]);
  const [newCarouselFiles, setNewCarouselFiles] = useState([]);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await storeService.get();
      const data = response.data;
      setFormData({
        store_name: data.store_name || '',
        tagline: data.tagline || '',
        description: data.description || '',
        phone: data.phone || '',
        email: data.email || '',
        address: data.address || '',
        business_hours: data.business_hours || '',
        logo_image: null,
      });
      setCurrentLogo(data.logo_image ? assetUrl(data.logo_image) : null);
      setCarouselImages((data.carousel_images || []).filter(Boolean));
      setNewCarouselFiles([]);
    } catch (err) {
      setError('Failed to load store settings');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field) => (e) => {
    setFormData({ ...formData, [field]: e.target.value });
  };

  const handleFileChange = (e) => {
    setFormData({ ...formData, logo_image: e.target.files[0] });
  };

  const handleCarouselFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setNewCarouselFiles((prev) => [...prev, ...files]);
    }
    e.target.value = '';
  };

  const removeCarouselImage = (url) => {
    setCarouselImages((prev) => prev.filter((u) => u !== url));
  };

  const removeNewCarouselFile = (index) => {
    setNewCarouselFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const data = new FormData();
      data.append('store_name', formData.store_name);
      data.append('tagline', formData.tagline);
      data.append('description', formData.description);
      data.append('phone', formData.phone);
      data.append('email', formData.email);
      data.append('address', formData.address);
      data.append('business_hours', formData.business_hours);
      if (formData.logo_image) {
        data.append('logo_image', formData.logo_image);
      }
      data.append('carousel_keep', JSON.stringify(carouselImages));
      newCarouselFiles.forEach((f) => data.append('carousel_image', f));
      await storeService.update(data);
      setSuccess('Store settings updated successfully');
      fetchSettings();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update store settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Loading text="Loading store settings..." />;
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Store Settings</h1>
          <p className="text-gray-600">Manage your store information, contact details, and branding</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchSettings} disabled={loading || saving}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError('')} />}
      {success && <SuccessAlert message={success} onClose={() => setSuccess('')} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* General info */}
        <Card padding="lg">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
              <Store className="w-5 h-5 text-amber-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">General Information</h2>
          </div>

          <div className="space-y-4 mb-6">
            <Input
              label="Store Name"
              type="text"
              value={formData.store_name}
              onChange={handleChange('store_name')}
              placeholder="e.g., Bromike Kitchen"
              required
            />
            <Input
              label="Tagline"
              type="text"
              value={formData.tagline}
              onChange={handleChange('tagline')}
              placeholder="e.g., Artisan Brownies Made with Love"
            />
            <div>
              <label className="flex items-center text-sm font-medium text-gray-700 mb-1">
                <FileText className="w-3.5 h-3.5 mr-1 text-gray-400" />
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={handleChange('description')}
                rows={4}
                placeholder="Short description about your store"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Store Logo</label>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                  <ImageIcon className="w-4 h-4 text-gray-500" />
                  <span className="text-sm text-gray-700">{formData.logo_image ? formData.logo_image.name : 'Choose image'}</span>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
                {formData.logo_image && (
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, logo_image: null })}
                    className="text-sm text-red-600 hover:underline flex items-center"
                  >
                    <X className="w-4 h-4 mr-1" /> Cancel
                  </button>
                )}
              </div>
              {currentLogo && (
                <div className="mt-3">
                  <p className="text-sm text-gray-600 mb-2">Current logo:</p>
                  <img
                    src={currentLogo}
                    alt="Store logo"
                    className="w-16 h-16 object-contain border border-gray-200 rounded-lg bg-white"
                  />
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Contact info */}
        <Card padding="lg">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Phone className="w-5 h-5 text-blue-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Contact &amp; Location</h2>
          </div>

          <div className="space-y-4 mb-6">
            <Input
              label="Phone"
              type="text"
              value={formData.phone}
              onChange={handleChange('phone')}
              placeholder="e.g., +62 812 3456 7890"
            />
            <Input
              label="Email"
              type="email"
              value={formData.email}
              onChange={handleChange('email')}
              placeholder="e.g., hello@store.com"
            />
            <Input
              label="Address"
              type="text"
              value={formData.address}
              onChange={handleChange('address')}
              placeholder="e.g., Jakarta, Indonesia"
            />
            <Input
              label="Business Hours"
              type="text"
              value={formData.business_hours}
              onChange={handleChange('business_hours')}
              placeholder="e.g., Monday-Sunday, 9:00 AM - 9:00 PM"
            />
          </div>
        </Card>

        {/* Preview */}
        <Card padding="lg" className="lg:col-span-1">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Tag className="w-5 h-5 text-purple-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Preview &amp; Save</h2>
          </div>

          <div className="bg-gray-900 text-gray-300 rounded-xl p-5 mb-6">
            <div className="flex items-center space-x-2 mb-3 min-w-0">
              {currentLogo ? (
                <img src={currentLogo} alt="Logo" className="w-8 h-8 object-contain flex-shrink-0" />
              ) : (
                <span className="text-2xl flex-shrink-0">🍫</span>
              )}
              <span className="text-lg font-bold text-white truncate min-w-0">{formData.store_name || 'Bromike Kitchen'}</span>
            </div>
            {formData.tagline && <p className="text-sm text-amber-300 mb-2">{formData.tagline}</p>}
            {formData.description && (
              <p className="text-sm text-gray-400 mb-3 leading-relaxed">{formData.description}</p>
            )}
            <ul className="space-y-1.5 text-xs">
              {formData.phone && (
                <li className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-gray-500" /> <span>{formData.phone}</span>
                </li>
              )}
              {formData.email && (
                <li className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-gray-500" /> <span>{formData.email}</span>
                </li>
              )}
              {formData.address && (
                <li className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-gray-500" /> <span>{formData.address}</span>
                </li>
              )}
              {formData.business_hours && (
                <li className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-gray-500" /> <span>{formData.business_hours}</span>
                </li>
              )}
            </ul>
          </div>

          <Button type="submit" onClick={handleSubmit} disabled={saving} className="w-full">
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
          <p className="text-xs text-gray-500 mt-3 text-center">
            Changes appear on the public site (footer, contact page, navbar).
          </p>
        </Card>
      </div>

      {/* Hero Carousel Images */}
      <Card padding="lg" className="mt-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
            <ImageIcon className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Hero Carousel Images</h2>
            <p className="text-sm text-gray-500">These images are shown in the auto-scrolling hero carousel on the homepage.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
          {carouselImages.map((url, idx) => (
            <div key={url} className="relative group rounded-xl overflow-hidden border border-gray-200">
              <img src={assetUrl(url)} alt={`Carousel ${idx + 1}`} className="w-full h-36 object-cover" />
              <button
                type="button"
                onClick={() => removeCarouselImage(url)}
                className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded-full hover:bg-red-700 transition-colors"
                title="Remove image"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="absolute bottom-2 left-2 bg-black/50 text-white text-xs px-2 py-0.5 rounded">
                {idx + 1}
              </span>
            </div>
          ))}

          {newCarouselFiles.map((file, idx) => (
            <div key={file.name + idx} className="relative group rounded-xl overflow-hidden border border-amber-300">
              <img src={URL.createObjectURL(file)} alt={file.name} className="w-full h-36 object-cover" />
              <button
                type="button"
                onClick={() => removeNewCarouselFile(idx)}
                className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded-full hover:bg-red-700 transition-colors"
                title="Remove image"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="absolute bottom-2 left-2 bg-amber-600 text-white text-xs px-2 py-0.5 rounded">
                New
              </span>
            </div>
          ))}

          <label className="flex flex-col items-center justify-center h-36 rounded-xl border-2 border-dashed border-gray-300 cursor-pointer hover:bg-gray-50 transition-colors text-gray-500">
            <Plus className="w-6 h-6 mb-2" />
            <span className="text-sm">Add Images</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleCarouselFiles}
              className="hidden"
            />
          </label>
        </div>

        <p className="text-xs text-gray-500">
          Images will be shown in order. Click <span className="text-red-600 font-medium">X</span> on an image to remove it before saving.
        </p>
      </Card>
    </div>
  );
};

export default StoreSettings;