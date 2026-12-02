import { AlertCircle, XCircle, X } from 'lucide-react';

const Error = ({
  title = 'Something went wrong',
  message = 'An error occurred. Please try again later.',
  onRetry = null,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center py-16 px-4 ${className}`}>
      <div className="mb-4">
        <XCircle className="w-16 h-16 text-red-400" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 text-center max-w-md mb-6">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors"
        >
          Try Again
        </button>
      )}
    </div>
  );
};

export const ErrorAlert = ({ message, onClose }) => (
  <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start">
    <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 mr-3 flex-shrink-0" />
    <div className="flex-1">
      <p className="text-sm text-red-800">{message}</p>
    </div>
    {onClose && (
      <button
        onClick={onClose}
        className="ml-3 text-red-400 hover:text-red-600 transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    )}
  </div>
);

export default Error;
