'use client';

import { useState } from 'react';
import useSWR, { mutate } from 'swr';
import { endpointsApi } from '@/lib/api';

function CreateEndpointModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (secret: string) => void;
}) {
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await endpointsApi.create({ url, description });
      onCreated(result.secret);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to create endpoint');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-4">Create Endpoint</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              URL
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/webhook"
              required
              className="w-full border rounded px-3 py-2"
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description (optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Production webhook"
              className="w-full border rounded px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SecretModal({
  secret,
  onClose,
}: {
  secret: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-lg">
        <h2 className="text-lg font-semibold text-green-600 mb-4">
          Endpoint Created
        </h2>
        <p className="text-sm text-gray-600 mb-2">
          Save this signing secret - it won&apos;t be shown again:
        </p>
        <code className="block bg-gray-100 p-3 rounded text-sm break-all mb-4">
          {secret}
        </code>
        <p className="text-sm text-gray-500 mb-4">
          Use this secret to verify webhook signatures in your application.
        </p>
        <button
          onClick={onClose}
          className="w-full bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700"
        >
          Done
        </button>
      </div>
    </div>
  );
}

export default function EndpointsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);

  const { data, error } = useSWR('endpoints', () => endpointsApi.list());

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this endpoint?')) return;
    try {
      await endpointsApi.delete(id);
      mutate('endpoints');
    } catch (error) {
      alert('Failed to delete endpoint');
    }
  };

  const handleToggle = async (id: string, isActive: boolean) => {
    try {
      await endpointsApi.update(id, { isActive: !isActive });
      mutate('endpoints');
    } catch (error) {
      alert('Failed to update endpoint');
    }
  };

  if (error) {
    return (
      <div className="bg-red-50 text-red-600 p-4 rounded">
        Failed to load endpoints: {error.message}
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Endpoints</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
        >
          Create Endpoint
        </button>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                URL
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Description
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Deliveries
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Status
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {data?.data.map((endpoint) => (
              <tr key={endpoint.id}>
                <td className="px-6 py-4">
                  <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                    {endpoint.url}
                  </code>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  {endpoint.description || '-'}
                </td>
                <td className="px-6 py-4 text-sm">
                  {endpoint.deliveryCount}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex px-2 py-1 text-xs font-medium rounded ${
                      endpoint.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {endpoint.isActive ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => handleToggle(endpoint.id, endpoint.isActive)}
                    className="text-sm text-indigo-600 hover:text-indigo-800 mr-4"
                  >
                    {endpoint.isActive ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    onClick={() => handleDelete(endpoint.id)}
                    className="text-sm text-red-600 hover:text-red-800"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {data?.data.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                  No endpoints yet. Create one to get started.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <CreateEndpointModal
          onClose={() => setShowCreate(false)}
          onCreated={(secret) => {
            setShowCreate(false);
            setCreatedSecret(secret);
            mutate('endpoints');
          }}
        />
      )}

      {createdSecret && (
        <SecretModal
          secret={createdSecret}
          onClose={() => setCreatedSecret(null)}
        />
      )}
    </div>
  );
}
