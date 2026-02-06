'use client';

import { useState, useEffect } from 'react';
import useSWR from 'swr';
import { deliveriesApi, authApi, setApiKey, getApiKey } from '@/lib/api';

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`text-3xl font-bold ${color}`}>{value.toLocaleString()}</p>
    </div>
  );
}

function SetupApiKey({ onComplete }: { onComplete: () => void }) {
  const [name, setName] = useState('Dashboard');
  const [loading, setLoading] = useState(false);
  const [createdKey, setCreatedKey] = useState<string | null>(null);

  const handleCreate = async () => {
    setLoading(true);
    try {
      const result = await authApi.createKey(name);
      setCreatedKey(result.key);
      setApiKey(result.key);
    } catch (error) {
      alert('Failed to create API key');
    } finally {
      setLoading(false);
    }
  };

  if (createdKey) {
    return (
      <div className="bg-white rounded-lg shadow p-6 max-w-lg mx-auto">
        <h2 className="text-lg font-semibold text-green-600 mb-4">
          API Key Created
        </h2>
        <p className="text-sm text-gray-600 mb-2">
          Save this key - it won&apos;t be shown again:
        </p>
        <code className="block bg-gray-100 p-3 rounded text-sm break-all mb-4">
          {createdKey}
        </code>
        <button
          onClick={onComplete}
          className="w-full bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700"
        >
          Continue to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6 max-w-lg mx-auto">
      <h2 className="text-lg font-semibold mb-4">Create API Key</h2>
      <p className="text-sm text-gray-600 mb-4">
        You need an API key to access the dashboard.
      </p>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Key name"
        className="w-full border rounded px-3 py-2 mb-4"
      />
      <button
        onClick={handleCreate}
        disabled={loading}
        className="w-full bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700 disabled:opacity-50"
      >
        {loading ? 'Creating...' : 'Create API Key'}
      </button>
    </div>
  );
}

export default function DashboardPage() {
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

  useEffect(() => {
    setHasApiKey(!!getApiKey());
  }, []);

  const { data: stats, error } = useSWR(
    hasApiKey ? 'stats' : null,
    () => deliveriesApi.stats(),
    { refreshInterval: 5000 },
  );

  if (hasApiKey === null) {
    return <div className="text-center py-12">Loading...</div>;
  }

  if (!hasApiKey) {
    return (
      <div className="py-12">
        <SetupApiKey onComplete={() => setHasApiKey(true)} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 text-red-600 p-4 rounded">
        Failed to load stats: {error.message}
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      {/* Delivery Stats */}
      <h2 className="text-lg font-semibold mb-4">Delivery Status</h2>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Pending"
          value={stats?.deliveries.pending ?? 0}
          color="text-yellow-600"
        />
        <StatCard
          label="Processing"
          value={stats?.deliveries.processing ?? 0}
          color="text-blue-600"
        />
        <StatCard
          label="Successful"
          value={stats?.deliveries.success ?? 0}
          color="text-green-600"
        />
        <StatCard
          label="Failed"
          value={stats?.deliveries.failed ?? 0}
          color="text-red-600"
        />
      </div>

      {/* Queue Stats */}
      <h2 className="text-lg font-semibold mb-4">Queue Status</h2>
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <StatCard
          label="Waiting"
          value={stats?.queue.waiting ?? 0}
          color="text-gray-600"
        />
        <StatCard
          label="Active"
          value={stats?.queue.active ?? 0}
          color="text-blue-600"
        />
        <StatCard
          label="Delayed"
          value={stats?.queue.delayed ?? 0}
          color="text-orange-600"
        />
        <StatCard
          label="Completed"
          value={stats?.queue.completed ?? 0}
          color="text-green-600"
        />
        <StatCard
          label="Failed"
          value={stats?.queue.failed ?? 0}
          color="text-red-600"
        />
      </div>
    </div>
  );
}
