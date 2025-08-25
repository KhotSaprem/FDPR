import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Hyperspeed from './Hyperspeed';

const Landing = () => {
  const [stats, setStats] = useState({
    totalUpdates: 0,
    organizations: 0,
    accuracy: 0
  });

  useEffect(() => {
    // Load real stats from localStorage or API
    const updates = JSON.parse(localStorage.getItem('modelUpdates') || '[]');
    const uniqueOrgs = new Set(updates.map(u => u.organizationId || u.clientId)).size;
    const avgAccuracy = updates.length > 0 
      ? updates.reduce((sum, u) => sum + (u.accuracy || 0), 0) / updates.length 
      : 0;

    setStats({
      totalUpdates: updates.length,
      organizations: uniqueOrgs,
      accuracy: avgAccuracy
    });
  }, []);

  return (
    <div className="page-container">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32">
          <div className="text-center">
            <div className="mb-8">
              <span className="inline-block px-4 py-2 bg-black/10 backdrop-blur-md rounded-full text-black/80 text-sm font-medium border border-black/20">
                🚀 Next-Generation Federated Learning Platform
              </span>
            </div>
            <h1 className="text-5xl md:text-7xl font-bold text-black mb-8 leading-tight">
              Privacy-First
              <span className="block bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent py-5">
                Federated Learning
              </span>
            </h1>
            <p className="text-xl text-black/80 mb-12 max-w-4xl mx-auto leading-relaxed">
              Revolutionize machine learning collaboration with our blockchain-enabled platform. 
              Train models together while keeping data private, secure, and verifiable.
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center mb-16">
              <Link
                to="/submit"
                className="btn-primary text-lg px-8 py-4"
              >
                🚀 Submit Model Update
              </Link>
              <Link
                to="/dashboard"
                className="btn-secondary text-lg px-8 py-4 text-black btn-accent"
              >
                📊 View Dashboard
              </Link>
            </div>
            
            {/* Live Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <div className="glass-card p-6 text-center">
                <div className="text-3xl font-bold text-black mb-2">{stats.totalUpdates}</div>
                <div className="text-black/70">Model Updates</div>
              </div>
              <div className="glass-card p-6 text-center">
                <div className="text-3xl font-bold text-black mb-2">{stats.organizations}</div>
                <div className="text-black/70">Organizations</div>
              </div>
              <div className="glass-card p-6 text-center">
                <div className="text-3xl font-bold text-black mb-2">
                  {(stats.accuracy * 100).toFixed(1)}%
                </div>
                <div className="text-black/70">Avg Accuracy</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="section-header text-center">
            <h2 className="text-4xl font-bold text-black mb-4">
              Enterprise-Grade Features
            </h2>
            <p className="text-xl text-black/80">
              Built with cutting-edge privacy and blockchain technologies
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="card card-hover text-center p-8">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <span className="text-3xl">🔒</span>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">
                Differential Privacy
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Advanced Laplace noise mechanism protects individual data points while preserving model utility and statistical accuracy
              </p>
            </div>
            
            <div className="card card-hover text-center p-8">
              <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <span className="text-3xl">⛓️</span>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">
                Blockchain Verification
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Immutable hash storage on Ethereum ensures complete transparency, traceability, and tamper-proof audit trails
              </p>
            </div>
            
            <div className="card card-hover text-center p-8">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-400 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <span className="text-3xl">🤝</span>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">
                Federated Collaboration
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Enable multiple organizations to collaborate on ML models without sharing sensitive raw data or compromising privacy
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* How It Works Section */}
      <div className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="section-header text-center">
            <h2 className="text-4xl font-bold text-black mb-4">
              Seamless Integration Process
            </h2>
            <p className="text-xl text-black/80">
              Enterprise-ready workflow in 4 simple steps
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="card card-hover text-center p-6">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 text-black rounded-2xl flex items-center justify-center mx-auto mb-6 font-bold text-2xl">
                1
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Submit Update</h3>
              <p className="text-gray-600">
                Securely submit your model parameters through our enterprise-grade interface
              </p>
            </div>
            
            <div className="card card-hover text-center p-6">
              <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-blue-600 text-black rounded-2xl flex items-center justify-center mx-auto mb-6 font-bold text-2xl">
                2
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Apply Privacy</h3>
              <p className="text-gray-600">
                Advanced differential privacy algorithms automatically protect your sensitive data
              </p>
            </div>
            
            <div className="card card-hover text-center p-6">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-600 text-black rounded-2xl flex items-center justify-center mx-auto mb-6 font-bold text-2xl">
                3
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Store Securely</h3>
              <p className="text-gray-600">
                Encrypted storage with immutable blockchain verification for complete audit trails
              </p>
            </div>
            
            <div className="card card-hover text-center p-6">
              <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-red-600 text-black rounded-2xl flex items-center justify-center mx-auto mb-6 font-bold text-2xl">
                4
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Track & Verify</h3>
              <p className="text-gray-600">
                Real-time monitoring and verification through comprehensive analytics dashboard
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="card p-12">
            <h2 className="text-4xl font-bold gradient-text mb-6">
              Ready to Transform Your ML Workflow?
            </h2>
            <p className="text-xl text-gray-600 mb-10">
              Join leading organizations in the future of privacy-preserving machine learning
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center">
              <Link
                to="/submit"
                className="btn-primary text-lg px-10 py-4"
              >
                🚀 Get Started Now
              </Link>
              <Link
                to="/organization"
                className="btn-secondary text-lg px-10 py-4 btn-accent"
              >
                📋 View Organizations
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;