'use client';

import { useState } from 'react';
import useSWR, { mutate } from 'swr';
import { authApi, getApiKey, setApiKey } from '@/lib/api';

export default function SettingsPage() {
  const [newKeyName, setNewKeyName] = useState('');
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [existingKey, setExistingKey] = useState('');
  const [showExistingKeyInput, setShowExistingKeyInput] = useState(false);

  const { data: keys, error } = useSWR('api-keys', () => authApi.listKeys());
  const currentKey = getApiKey();

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;

    setLoading(true);
    try {
      const result = await authApi.createKey(newKeyName);
      setCreatedKey(result.key);
      setNewKeyName('');
      mutate('api-keys');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to create API key');
    } finally {
      setLoading(false);
    }
  };

  const handleUseKey = () => {
    if (createdKey) {
      setApiKey(createdKey);
      setCreatedKey(null);
      window.location.reload();
    }
  };

  const handleSetExistingKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (existingKey.trim()) {
      setApiKey(existingKey.trim());
      setExistingKey('');
      setShowExistingKeyInput(false);
      window.location.reload();
    }
  };

  const handleClearKey = () => {
    if (confirm('Are you sure you want to clear your API key? You will need to enter it again.')) {
      localStorage.removeItem('webhook_vault_api_key');
      window.location.reload();
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      {/* Current API Key */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Current API Key</h2>
        {currentKey ? (
          <div className="flex items-center justify-between">
            <code className="bg-gray-100 px-3 py-2 rounded text-sm">
              {currentKey.substring(0, 20)}...
            </code>
            <div className="space-x-2">
              <button
                onClick={() => setShowExistingKeyInput(!showExistingKeyInput)}
                className="text-sm text-indigo-600 hover:text-indigo-800"
              >
                Change Key
              </button>
              <button
                onClick={handleClearKey}
                className="text-sm text-red-600 hover:text-red-800"
              >
                Clear
              </button>
            </div>
          </div>
        ) : (
          <p className="text-gray-500">No API key configured</p>
        )}

        {showExistingKeyInput && (
          <form onSubmit={handleSetExistingKey} className="mt-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={existingKey}
                onChange={(e) => setExistingKey(e.target.value)}
                placeholder="Paste your API key (wv_live_...)"
                className="flex-1 border rounded px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700"
              >
                Set Key
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Create New API Key */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Create New API Key</h2>

        {createdKey ? (
          <div className="bg-green-50 border border-green-200 rounded p-4">
            <p className="text-sm text-green-800 font-medium mb-2">
              API Key Created Successfully
            </p>
            <p className="text-sm text-green-700 mb-2">
              Save this key now - it won't be shown again:
            </p>
            <code className="block bg-white p-3 rounded text-sm break-all mb-4 border">
              {createdKey}
            </code>
            <div className="flex gap-2">
              <button
                onClick={() => navigator.clipboard.writeText(createdKey)}
                className="px-4 py-2 border border-gray-300 text-sm rounded hover:bg-gray-50"
              >
                Copy to Clipboard
              </button>
              <button
                onClick={handleUseKey}
                className="px-4 py-2 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700"
              >
                Use This Key
              </button>
              <button
                onClick={() => setCreatedKey(null)}
                className="px-4 py-2 text-gray-600 text-sm hover:text-gray-800"
              >
                Dismiss
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateKey} className="flex gap-2">
            <input
              type="text"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="Key name (e.g., Production, Development)"
              className="flex-1 border rounded px-3 py-2"
            />
            <button
              type="submit"
              disabled={loading || !newKeyName.trim()}
              className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Key'}
            </button>
          </form>
        )}
      </div>

      {/* Existing API Keys */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h2 className="text-lg font-semibold">API Keys</h2>
        </div>

        {error ? (
          <div className="p-6 text-red-600">Failed to load API keys</div>
        ) : !keys ? (
          <div className="p-6 text-gray-500">Loading...</div>
        ) : keys.length === 0 ? (
          <div className="p-6 text-gray-500">No API keys created yet</div>
        ) : (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Key Prefix
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Last Used
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {keys.map((key) => (
                <tr key={key.id}>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {key.name}
                  </td>
                  <td className="px-6 py-4">
                    <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                      {key.keyPrefix}...
                    </code>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {key.lastUsedAt
                      ? new Date(key.lastUsedAt).toLocaleString()
                      : 'Never'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
