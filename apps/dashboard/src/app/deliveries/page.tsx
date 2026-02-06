'use client';

import { useState } from 'react';
import useSWR, { mutate } from 'swr';
import { deliveriesApi } from '@/lib/api';

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  processing: 'bg-blue-100 text-blue-800',
  success: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
};

function DeliveryDetailModal({
  deliveryId,
  onClose,
}: {
  deliveryId: string;
  onClose: () => void;
}) {
  const { data, error } = useSWR(`delivery-${deliveryId}`, () =>
    deliveriesApi.get(deliveryId),
  );

  if (error) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-2xl">
          <p className="text-red-600">Failed to load delivery details</p>
          <button onClick={onClose} className="mt-4 text-gray-600">
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-2xl max-h-[80vh] overflow-auto">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-lg font-semibold">Delivery Details</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            Close
          </button>
        </div>

        {!data ? (
          <p>Loading...</p>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-500">
                Status
              </label>
              <span
                className={`inline-flex px-2 py-1 text-sm font-medium rounded ${statusColors[data.status]}`}
              >
                {data.status}
              </span>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-500">
                Event Type
              </label>
              <p className="text-sm">{data.eventType}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-500">
                Attempts
              </label>
              <p className="text-sm">{data.attempts}</p>
            </div>

            {data.lastError && (
              <div>
                <label className="block text-sm font-medium text-gray-500">
                  Last Error
                </label>
                <p className="text-sm text-red-600 bg-red-50 p-2 rounded">
                  {data.lastError}
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">
                Payload
              </label>
              <pre className="text-sm bg-gray-100 p-3 rounded overflow-auto max-h-64">
                {JSON.stringify(data.payload, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function DeliveriesPage() {
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [selectedDelivery, setSelectedDelivery] = useState<string | null>(null);

  const { data, error } = useSWR(
    ['deliveries', statusFilter],
    () => deliveriesApi.list({ status: statusFilter || undefined }),
    { refreshInterval: 5000 },
  );

  const handleRetry = async (id: string) => {
    try {
      await deliveriesApi.retry(id);
      mutate(['deliveries', statusFilter]);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to retry');
    }
  };

  if (error) {
    return (
      <div className="bg-red-50 text-red-600 p-4 rounded">
        Failed to load deliveries: {error.message}
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Deliveries</h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border rounded px-3 py-2"
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="success">Success</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Event
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Endpoint
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Attempts
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Created
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {data?.data.map((delivery) => (
              <tr key={delivery.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <button
                    onClick={() => setSelectedDelivery(delivery.id)}
                    className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
                  >
                    {delivery.eventType}
                  </button>
                </td>
                <td className="px-6 py-4">
                  <code className="text-xs bg-gray-100 px-2 py-1 rounded truncate max-w-xs block">
                    {delivery.endpoint.url}
                  </code>
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex px-2 py-1 text-xs font-medium rounded ${statusColors[delivery.status]}`}
                  >
                    {delivery.status}
                  </span>
                  {delivery.lastStatusCode && (
                    <span className="ml-2 text-xs text-gray-500">
                      HTTP {delivery.lastStatusCode}
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 text-sm">{delivery.attempts}</td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {new Date(delivery.createdAt).toLocaleString()}
                </td>
                <td className="px-6 py-4 text-right">
                  {delivery.status === 'failed' && (
                    <button
                      onClick={() => handleRetry(delivery.id)}
                      className="text-sm text-indigo-600 hover:text-indigo-800"
                    >
                      Retry
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {data?.data.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                  No deliveries found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedDelivery && (
        <DeliveryDetailModal
          deliveryId={selectedDelivery}
          onClose={() => setSelectedDelivery(null)}
        />
      )}
    </div>
  );
}
