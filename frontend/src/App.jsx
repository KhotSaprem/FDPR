import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import Landing from './pages/Landing';
import SubmitUpdate from './pages/SubmitUpdate';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import Organization from './pages/Organization';
import MLTrainingInterface from './components/MLTrainingInterface';
import ModelOptimizer from './components/ModelOptimizer';
import FederatedAggregationInterface from './components/FederatedAggregationInterface';
import WalletConnection from './components/WalletConnection';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './hooks/useAuth';

const Navigation = () => {
  const location = useLocation();
  const { user, organization } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  const isActive = (path) => {
    return location.pathname === path;
  };

  // Don't show navigation on landing page
  if (location.pathname === '/') {
    return null;
  }

  const navigationItems = [
    { path: '/submit', label: 'Submit Update' },
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/organizations', label: 'Organizations' },
    { path: '/profile', label: 'Profile' },
    { path: '/ml-training', label: 'ML Training' },
    { path: '/model-optimizer', label: 'Model Optimizer' },
    { path: '/federated-aggregation', label: 'Federated Aggregation' }
  ];

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Left side - Logo and Contract Address */}
          <div className="flex items-center space-x-4">
            <Link to="/" className="text-xl font-bold text-gray-900">
              {import.meta.env.VITE_APP_NAME || 'FederatedDPRegistry'}
            </Link>
            
            {/* Contract Address Display */}
            <div className="hidden sm:flex items-center space-x-2 text-xs text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
              <span>Contract: {(import.meta.env.VITE_FEDERATED_CONTRACT_ADDRESS || import.meta.env.VITE_CONTRACT_ADDRESS || '').slice(0, 6)}...{(import.meta.env.VITE_FEDERATED_CONTRACT_ADDRESS || import.meta.env.VITE_CONTRACT_ADDRESS || '').slice(-4)}</span>
            </div>
          </div>

          {/* Right side - Wallet Connection and Menu */}
          <div className="flex items-center space-x-4">
            <WalletConnection />
            
            {/* Hamburger Menu Button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {isMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile/Hamburger Menu */}
        {isMenuOpen && (
          <div className="border-t border-gray-200 py-4">
            <div className="space-y-1">
              {/* Organization info */}
              {user && organization && (
                <div className="px-3 py-2 text-sm text-gray-600 border-b border-gray-100 mb-2">
                  <div className="font-medium">{organization.name}</div>
                  <div className="text-xs text-gray-500">Organization</div>
                </div>
              )}
              
              {/* Navigation Links */}
              {navigationItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMenuOpen(false)}
                  className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive(item.path)
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen relative">
          {/* Fixed background that applies to entire app */}
          <div className="fixed inset-0 -z-10 h-full w-full bg-white [background:radial-gradient(125%_125%_at_50%_10%,#fff_40%,#63e_100%)]"></div>

          <Navigation />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/submit" element={<SubmitUpdate />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/organizations" element={<Organization />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/ml-training" element={<MLTrainingInterface />} />
            <Route path="/model-optimizer" element={<ModelOptimizer />} />
            <Route path="/federated-aggregation" element={<FederatedAggregationInterface />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;