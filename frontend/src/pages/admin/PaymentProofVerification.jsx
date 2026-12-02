import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { paymentProofService } from '../../services/paymentProofService';
import { assetUrl } from '../../services/api';
import { Check, X, Image as ImageIcon, Clock, User, RefreshCw, Filter, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import Card from '../../ui/Card';
import Button from '../../ui/Button';
import Modal from '../../ui/Modal';
import Loading from '../../ui/Loading';
import Empty from '../../ui/Empty';
import { ErrorAlert } from '../../ui/Error';

const PaymentProofVerification = () => {
  const location = useLocation();
  const [proofs, setProofs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedProof, setSelectedProof] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [statusFilter, setStatusFilter] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get('status') || 'all';
  });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [itemsPerPage] = useState(6);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const next = params.get('status') || 'all';
    setStatusFilter((prev) => (prev === next ? prev : next));
  }, [location.search]);

  // Debounce the search input before it hits the API (so we do not fire a
  // request on every keystroke).
  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(searchInput.trim());
    }, 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  // Any change to the active filter/search lands us back on page 1.
  useEffect(() => {
    setPage(1);
  }, [statusFilter, search]);

  useEffect(() => {
    fetchProofs();
  }, [statusFilter, search, page]);

  const fetchProofs = async () => {
    try {
      setLoading(true);
      const response = await paymentProofService.getAll(search, statusFilter);
      const all = response.data ?? [];
      setProofs(all);

      const totalPages = Math.max(1, Math.ceil(all.length / itemsPerPage));
      setPage((prev) => (prev > totalPages ? totalPages : prev));
    } catch (err) {
      setError('Failed to load payment proofs');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Client-side pagination over the already-fetched (already filtered) list —
  // the backend sends the whole filtered set in one response, so we slice it
  // here for display and clamp the page so it never exceeds the last page.
  const totalPages = Math.max(1, Math.ceil(proofs.length / itemsPerPage));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedProofs = proofs.slice(startIndex, startIndex + itemsPerPage);
  const totalCount = proofs.length;

  const handleApprove = async (proofId) => {
    try {
      await paymentProofService.approve(proofId);
      fetchProofs();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to approve payment proof');
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      setError('Please provide a rejection reason');
      return;
    }

    try {
      await paymentProofService.reject(selectedProof.id, rejectionReason);
      setShowRejectModal(false);
      setRejectionReason('');
      setSelectedProof(null);
      fetchProofs();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reject payment proof');
    }
  };

  const openRejectModal = (proof) => {
    setSelectedProof(proof);
    setShowRejectModal(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return <Loading text="Loading payment proofs..." />;
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Payment Proof Verification</h1>
          <p className="text-gray-600">Review and verify customer payment proofs</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchProofs} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError('')} />}

      {proofs.length === 0 ? (
        <Card padding="lg">
          <Empty
            icon="image"
            title="No payment proofs found"
            description="Payment proofs will appear here when customers submit them."
          />
        </Card>
      ) : (
        <>
          <Card padding="md" className="mb-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Filter className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600">Filter by status:</span>
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by payment proof (e.g. Order #138)"
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm"
                />
              </div>
            </div>
          </Card>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedProofs.map((proof) => (
            <Card key={proof.id} padding="md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Order #{proof.order_id}</h3>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(proof.status)}`}>
                  {proof.status.charAt(0).toUpperCase() + proof.status.slice(1)}
                </span>
              </div>

              <div className="mb-4 bg-gray-100 rounded-lg p-4 flex items-center justify-center">
                <img
                  src={assetUrl(proof.file_path)}
                  alt="Payment proof"
                  className="max-h-48 object-contain"
                />
              </div>

              <div className="space-y-2 mb-4 text-sm text-gray-600">
                <div className="flex items-start">
                  <Clock className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="min-w-0 break-words">Submitted: {new Date(proof.created_at).toLocaleString()}</span>
                </div>
                {proof.verified_at && (
                  <div className="flex items-start">
                    <Clock className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                    <span className="min-w-0 break-words">Verified: {new Date(proof.verified_at).toLocaleString()}</span>
                  </div>
                )}
                {proof.verified_by && (
                  <div className="flex items-start">
                    <User className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                    <span className="min-w-0 break-words">Verified by: {proof.verified_by}</span>
                  </div>
                )}
              </div>

              {proof.rejection_reason && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-700">
                    <span className="font-medium">Rejection reason:</span> {proof.rejection_reason}
                  </p>
                </div>
              )}

              {proof.status === 'pending' && (
                <div className="flex space-x-2">
                  <Button
                    variant="success"
                    className="flex-1"
                    onClick={() => handleApprove(proof.id)}
                  >
                    <Check className="w-4 h-4 mr-2" />
                    Approve
                  </Button>
                  <Button
                    variant="danger"
                    className="flex-1"
                    onClick={() => openRejectModal(proof)}
                  >
                    <X className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                </div>
              )}
            </Card>
          ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-6">
            <div className="text-sm text-gray-600">
              Page {safePage} of {totalPages} ({totalCount} total)
            </div>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.max(1, safePage - 1))}
                disabled={safePage === 1}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.min(totalPages, safePage + 1))}
                disabled={safePage === totalPages}
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        </>
      )}

      <Modal
        isOpen={showRejectModal}
        onClose={() => {
          setShowRejectModal(false);
          setRejectionReason('');
          setSelectedProof(null);
        }}
        title="Reject Payment Proof"
      >
        {selectedProof && (
          <div className="space-y-4">
            <div className="bg-gray-100 rounded-lg p-4 flex items-center justify-center">
              <img
                src={assetUrl(selectedProof.file_path)}
                alt="Payment proof"
                className="max-h-48 object-contain"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Rejection Reason
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows="3"
                placeholder="Please explain why you are rejecting this payment proof..."
                required
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500 focus:ring-offset-1 focus:outline-none transition-all duration-200 text-gray-900 placeholder-gray-400"
              />
            </div>
            <div className="flex justify-end space-x-3">
              <Button
                variant="secondary"
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectionReason('');
                  setSelectedProof(null);
                }}
              >
                Cancel
              </Button>
              <Button variant="danger" onClick={handleReject}>
                Reject
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PaymentProofVerification;
