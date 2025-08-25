import React, { useState } from 'react';
import { useOrganization } from '../hooks/useAuth';

const OrganizationProfile = ({ organization, onUpdate, onCancel, isEditing = false }) => {
  const [editMode, setEditMode] = useState(isEditing);
  const [formData, setFormData] = useState({
    name: organization?.name || '',
    description: organization?.description || '',
    contactEmail: organization?.contactEmail || '',
    walletAddress: organization?.walletAddress || '',
    privacyEpsilon: organization?.settings?.privacyEpsilon || 1.0,
    autoApproveUpdates: organization?.settings?.autoApproveUpdates || false,
    emailNotifications: organization?.settings?.notificationPreferences?.emailNotifications || true,
    roundNotifications: organization?.settings?.notificationPreferences?.roundNotifications || true
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const { updateOrganization } = useOrganization();

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (type === 'number' ? parseFloat(value) : value)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      setError(null);
      
      const updateData = {
        name: formData.name,
        description: formData.description,
        contactEmail: formData.contactEmail,
        walletAddress: formData.walletAddress,
        settings: {
          privacyEpsilon: formData.privacyEpsilon,
          autoApproveUpdates: formData.autoApproveUpdates,
          notificationPreferences: {
            emailNotifications: formData.emailNotifications,
            roundNotifications: formData.roundNotifications
          }
        }
      };

      const updatedOrg = await updateOrganization(updateData);
      setEditMode(false);
      
      if (onUpdate) onUpdate(updatedOrg);
    } catch (error) {
      console.error('Error updating organization:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setEditMode(false);
    // Reset form data to original values
    setFormData({
      name: organization?.name || '',
      description: organization?.description || '',
      contactEmail: organization?.contactEmail || '',
      walletAddress: organization?.walletAddress || '',
      privacyEpsilon: organization?.settings?.privacyEpsilon || 1.0,
      autoApproveUpdates: organization?.settings?.autoApproveUpdates || false,
      emailNotifications: organization?.settings?.notificationPreferences?.emailNotifications || true,
      roundNotifications: organization?.settings?.notificationPreferences?.roundNotifications || true
    });
    setError(null);
    
    if (onCancel) onCancel();
  };

  if (!organization && !isEditing) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">No organization selected</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">
          {editMode ? 'Edit Organization' : 'Organization Profile'}
        </h2>
        {!editMode && (
          <button
            onClick={() => setEditMode(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Edit Profile
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      )}

      {editMode ? (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Organization Name *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="contactEmail" className="block text-sm font-medium text-gray-700 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                id="contactEmail"
                name="contactEmail"
                value={formData.contactEmail}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div>
            <label htmlFor="walletAddress" className="block text-sm font-medium text-gray-700 mb-1">
              Wallet Address
            </label>
            <input
              type="text"
              id="walletAddress"
              name="walletAddress"
              value={formData.walletAddress}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="0x..."
            />
          </div>

          {/* Privacy Settings */}
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Privacy Settings</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="privacyEpsilon" className="block text-sm font-medium text-gray-700 mb-1">
                  Privacy Epsilon
                </label>
                <input
                  type="number"
                  id="privacyEpsilon"
                  name="privacyEpsilon"
                  value={formData.privacyEpsilon}
                  onChange={handleInputChange}
                  min="0.1"
                  max="10"
                  step="0.1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Lower values provide stronger privacy (0.1-10.0)
                </p>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="autoApproveUpdates"
                  name="autoApproveUpdates"
                  checked={formData.autoApproveUpdates}
                  onChange={handleInputChange}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="autoApproveUpdates" className="ml-2 block text-sm text-gray-700">
                  Auto-approve updates
                </label>
              </div>
            </div>
          </div>

          {/* Notification Settings */}
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Notification Preferences</h3>
            
            <div className="space-y-3">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="emailNotifications"
                  name="emailNotifications"
                  checked={formData.emailNotifications}
                  onChange={handleInputChange}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="emailNotifications" className="ml-2 block text-sm text-gray-700">
                  Email notifications
                </label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="roundNotifications"
                  name="roundNotifications"
                  checked={formData.roundNotifications}
                  onChange={handleInputChange}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="roundNotifications" className="ml-2 block text-sm text-gray-700">
                  Round notifications
                </label>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex gap-3 pt-6 border-t">
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </div>
              ) : (
                'Save Changes'
              )}
            </button>
            
            <button
              type="button"
              onClick={handleCancel}
              className="bg-gray-200 text-gray-700 px-6 py-2 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-6">
          {/* Organization Info Display */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">Organization Name</h3>
              <p className="mt-1 text-lg text-gray-900">{organization.name}</p>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">Contact Email</h3>
              <p className="mt-1 text-lg text-gray-900">{organization.contactEmail || 'Not provided'}</p>
            </div>
          </div>

          {organization.description && (
            <div>
              <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">Description</h3>
              <p className="mt-1 text-gray-900">{organization.description}</p>
            </div>
          )}

          {organization.walletAddress && (
            <div>
              <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">Wallet Address</h3>
              <p className="mt-1 text-sm font-mono text-gray-900 break-all">{organization.walletAddress}</p>
            </div>
          )}

          {/* Statistics */}
          {organization.stats && (
            <div className="border-t pt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Statistics</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{organization.stats.totalUpdates || 0}</div>
                  <div className="text-sm text-gray-500">Total Updates</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{organization.stats.totalContributionScore || 0}</div>
                  <div className="text-sm text-gray-500">Contribution Score</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {organization.stats.averageAccuracy ? `${(organization.stats.averageAccuracy * 100).toFixed(1)}%` : '0%'}
                  </div>
                  <div className="text-sm text-gray-500">Avg Accuracy</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-600">
                    {organization.members ? Object.keys(organization.members).length : 0}
                  </div>
                  <div className="text-sm text-gray-500">Members</div>
                </div>
              </div>
            </div>
          )}

          {/* Settings Display */}
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="text-sm font-medium text-gray-500">Privacy Epsilon:</span>
                <span className="ml-2 text-gray-900">{organization.settings?.privacyEpsilon || 1.0}</span>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Auto-approve Updates:</span>
                <span className="ml-2 text-gray-900">
                  {organization.settings?.autoApproveUpdates ? 'Enabled' : 'Disabled'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrganizationProfile;