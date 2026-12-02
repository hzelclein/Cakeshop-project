import { useState, useEffect } from 'react';
import { paymentService } from '../../services/paymentService';
import { assetUrl } from '../../services/api';
import { CreditCard, Building2, QrCode, Save, RefreshCw } from 'lucide-react';
import Card from '../../ui/Card';
import Button from '../../ui/Button';
import Input from '../../ui/Input';
import Loading from '../../ui/Loading';
import { ErrorAlert } from '../../ui/Error';
import { SuccessAlert } from '../../ui/Success';

const PaymentSettings = () => {
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    cod: { is_active: false },
    transfer: { bank_name: '', account_name: '', account_number: '', is_active: false },
    qris: { is_active: false, qris_image: null },
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const response = await paymentService.getAll();
      setSettings(response.data);
      
      // Initialize form data with current settings
      const initialFormData = {
        cod: { is_active: false },
        transfer: { bank_name: '', account_name: '', account_number: '', is_active: false },
        qris: { is_active: false, qris_image: null },
      };

      response.data.forEach((setting) => {
        if (setting.type === 'cod') {
          initialFormData.cod = { is_active: setting.is_active === 1 };
        } else if (setting.type === 'transfer') {
          initialFormData.transfer = {
            bank_name: setting.bank_name || '',
            account_name: setting.account_name || '',
            account_number: setting.account_number || '',
            is_active: setting.is_active === 1,
          };
        } else if (setting.type === 'qris') {
          initialFormData.qris = {
            is_active: setting.is_active === 1,
            qris_image: null,
          };
        }
      });

      setFormData(initialFormData);
    } catch (err) {
      setError('Failed to load payment settings');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCODSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await paymentService.updateCOD({ is_active: formData.cod.is_active });
      setSuccess('COD settings updated successfully');
      fetchSettings();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update COD settings');
    }
  };

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await paymentService.updateTransfer(formData.transfer);
      setSuccess('Transfer settings updated successfully');
      fetchSettings();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update transfer settings');
    }
  };

  const handleQRISSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const data = new FormData();
      data.append('is_active', formData.qris.is_active);
      if (formData.qris.qris_image) {
        data.append('qris_image', formData.qris.qris_image);
      }
      await paymentService.updateQRIS(data);
      setSuccess('QRIS settings updated successfully');
      fetchSettings();
      setFormData({ ...formData, qris: { ...formData.qris, qris_image: null } });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update QRIS settings');
    }
  };

  const handleFileChange = (e) => {
    setFormData({ ...formData, qris: { ...formData.qris, qris_image: e.target.files[0] } });
  };

  const getQRISImage = () => {
    const qrisSetting = settings.find((s) => s.type === 'qris');
    return qrisSetting?.qris_image ? assetUrl(qrisSetting.qris_image) : null;
  };

  if (loading) {
    return <Loading text="Loading payment settings..." />;
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Payment Settings</h1>
          <p className="text-gray-600">Configure payment methods for your store</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchSettings} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError('')} />}
      {success && <SuccessAlert message={success} onClose={() => setSuccess('')} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* COD Settings */}
        <Card padding="lg">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-amber-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900">Cash on Delivery</h2>
            </div>
            <form onSubmit={handleCODSubmit}>
              <div className="flex items-center mb-6">
                <input
                  type="checkbox"
                  id="cod_active"
                  checked={formData.cod.is_active}
                  onChange={(e) => setFormData({ ...formData, cod: { is_active: e.target.checked } })}
                  className="h-4 w-4 text-amber-600 focus:ring-amber-500 border-gray-300 rounded"
                />
                <label htmlFor="cod_active" className="ml-2 text-sm text-gray-700">
                  Enable COD payment method
                </label>
              </div>
              <Button type="submit" className="w-full">
                <Save className="w-4 h-4 mr-2" />
                Save Settings
              </Button>
            </form>
          </Card>

          {/* Transfer Settings */}
          <Card padding="lg">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Building2 className="w-5 h-5 text-blue-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900">Bank Transfer</h2>
            </div>
            <form onSubmit={handleTransferSubmit}>
              <div className="space-y-4 mb-6">
                <Input
                  label="Bank Name"
                  type="text"
                  value={formData.transfer.bank_name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      transfer: { ...formData.transfer, bank_name: e.target.value },
                    })
                  }
                  placeholder="e.g., BCA, Mandiri, BNI"
                  required
                />
                <Input
                  label="Account Name"
                  type="text"
                  value={formData.transfer.account_name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      transfer: { ...formData.transfer, account_name: e.target.value },
                    })
                  }
                  placeholder="e.g., Cake Shop"
                  required
                />
                <Input
                  label="Account Number"
                  type="text"
                  value={formData.transfer.account_number}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      transfer: { ...formData.transfer, account_number: e.target.value },
                    })
                  }
                  placeholder="e.g., 1234567890"
                  required
                />
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="transfer_active"
                    checked={formData.transfer.is_active}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        transfer: { ...formData.transfer, is_active: e.target.checked },
                      })
                    }
                    className="h-4 w-4 text-amber-600 focus:ring-amber-500 border-gray-300 rounded"
                  />
                  <label htmlFor="transfer_active" className="ml-2 text-sm text-gray-700">
                    Enable bank transfer
                  </label>
                </div>
              </div>
              <Button type="submit" className="w-full">
                <Save className="w-4 h-4 mr-2" />
                Save Settings
              </Button>
            </form>
          </Card>

          {/* QRIS Settings */}
          <Card padding="lg">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <QrCode className="w-5 h-5 text-purple-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900">QRIS</h2>
            </div>
            <form onSubmit={handleQRISSubmit}>
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    QRIS Image
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  />
                  {getQRISImage() && (
                    <div className="mt-3">
                      <p className="text-sm text-gray-600 mb-2">Current QRIS image:</p>
                      <img
                        src={getQRISImage()}
                        alt="QRIS"
                        className="w-32 h-32 object-contain border border-gray-200 rounded-lg"
                      />
                    </div>
                  )}
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="qris_active"
                    checked={formData.qris.is_active}
                    onChange={(e) =>
                      setFormData({ ...formData, qris: { ...formData.qris, is_active: e.target.checked } })
                    }
                    className="h-4 w-4 text-amber-600 focus:ring-amber-500 border-gray-300 rounded"
                  />
                  <label htmlFor="qris_active" className="ml-2 text-sm text-gray-700">
                    Enable QRIS payment
                  </label>
                </div>
              </div>
              <Button type="submit" className="w-full">
                <Save className="w-4 h-4 mr-2" />
                Save Settings
              </Button>
            </form>
          </Card>
        </div>
    </div>
  );
};

export default PaymentSettings;
