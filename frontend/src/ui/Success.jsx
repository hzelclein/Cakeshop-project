import { CheckCircle, X } from 'lucide-react';

const Success = ({
  title = 'Success',
  message = 'Operation completed successfully.',
  action = null,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center py-16 px-4 ${className}`}>
      <div className="mb-4">
        <CheckCircle className="w-16 h-16 text-green-500" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 text-center max-w-md mb-6">{message}</p>
      {action && <div>{action}</div>}
    </div>
  );
};

export const SuccessAlert = ({ message, onClose }) => (
  <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start">
    <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 mr-3 flex-shrink-0" />
    <div className="flex-1">
      <p className="text-sm text-green-800">{message}</p>
    </div>
    {onClose && (
      <button
        onClick={onClose}
        className="ml-3 text-green-400 hover:text-green-600 transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    )}
  </div>
);

export default Success;
