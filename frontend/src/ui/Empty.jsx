import { Package, Search, AlertCircle } from 'lucide-react';

const Empty = ({
  icon = 'package',
  title = 'No data found',
  description = 'There are no items to display at the moment.',
  action = null,
  className = '',
}) => {
  const icons = {
    package: <Package className="w-16 h-16 text-gray-300" />,
    search: <Search className="w-16 h-16 text-gray-300" />,
    alert: <AlertCircle className="w-16 h-16 text-gray-300" />,
  };

  return (
    <div className={`flex flex-col items-center justify-center py-16 px-4 ${className}`}>
      <div className="mb-4">{icons[icon] || icons.package}</div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 text-center max-w-md mb-6">{description}</p>
      {action && <div>{action}</div>}
    </div>
  );
};

export default Empty;
