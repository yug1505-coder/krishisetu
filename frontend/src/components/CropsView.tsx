import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api';

export interface Crop {
  id: number;
  name: string;
  variety: string | null;
  planted_date: string | null;
  area_acres: string | number | null;
  status: string;
  created_at: string;
}

const STATUS_OPTIONS = ['active', 'flowering', 'harvested', 'fallow'];

export function CropsView() {
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [variety, setVariety] = useState('');
  const [plantedDate, setPlantedDate] = useState('');
  const [areaAcres, setAreaAcres] = useState('');
  const [status, setStatus] = useState('active');
  const [submitting, setSubmitting] = useState(false);

  async function loadCrops() {
    try {
      setError(null);
      const data = await apiRequest<{ crops: Crop[] }>('/api/crops');
      setCrops(data.crops);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load crops');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCrops();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setError(null);

    try {
      const data = await apiRequest<{ crop: Crop }>('/api/crops', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          variety: variety.trim() || undefined,
          planted_date: plantedDate || undefined,
          area_acres: areaAcres ? Number(areaAcres) : undefined,
          status,
        }),
      });
      setCrops((prev) => [data.crop, ...prev]);
      setName('');
      setVariety('');
      setPlantedDate('');
      setAreaAcres('');
      setStatus('active');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add crop');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(cropId: number, nextStatus: string) {
    try {
      setError(null);
      const data = await apiRequest<{ crop: Crop }>(`/api/crops/${cropId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      setCrops((prev) => prev.map((c) => (c.id === cropId ? data.crop : c)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update crop');
    }
  }

  async function handleDelete(cropId: number) {
    try {
      setError(null);
      await apiRequest(`/api/crops/${cropId}`, { method: 'DELETE' });
      setCrops((prev) => prev.filter((c) => c.id !== cropId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete crop');
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Add New Crop</h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Crop name (e.g. Wheat)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="text"
            value={variety}
            onChange={(e) => setVariety(e.target.value)}
            placeholder="Variety (e.g. HD-2967)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="date"
            value={plantedDate}
            onChange={(e) => setPlantedDate(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="number"
            step="0.1"
            min="0"
            value={areaAcres}
            onChange={(e) => setAreaAcres(e.target.value)}
            placeholder="Area (acres)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition"
          >
            <Plus className="h-4 w-4" />
            <span>{submitting ? 'Adding...' : 'Add Crop'}</span>
          </button>
        </form>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Your Crops</h2>
          <span className="text-xs font-medium text-slate-500">{crops.length} total</span>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading crops...</div>
        ) : crops.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No crops added yet. Add your first crop above.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 font-medium">Name</th>
                  <th className="px-6 py-3 font-medium">Variety</th>
                  <th className="px-6 py-3 font-medium">Planted</th>
                  <th className="px-6 py-3 font-medium">Area (acres)</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {crops.map((crop) => (
                  <tr key={crop.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3.5 font-medium text-slate-900">{crop.name}</td>
                    <td className="px-6 py-3.5 text-slate-600">{crop.variety || '—'}</td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {crop.planted_date ? crop.planted_date.slice(0, 10) : '—'}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {crop.area_acres !== null ? crop.area_acres : '—'}
                    </td>
                    <td className="px-6 py-3.5">
                      <select
                        value={crop.status}
                        onChange={(e) => handleStatusChange(crop.id, e.target.value)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 capitalize focus:border-emerald-500 focus:outline-none"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(crop.id)}
                        title="Delete crop"
                        className="inline-flex items-center justify-center rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
