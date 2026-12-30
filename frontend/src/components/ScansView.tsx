import { useEffect, useState, type FormEvent } from 'react';
import { ScanSearch, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { Crop } from './CropsView';

interface ScanItem {
  id: number;
  crop_id: number | null;
  crop_name: string | null;
  image_url: string | null;
  notes: string | null;
  symptoms: string | null;
  disease_name: string | null;
  confidence: number | null;
  severity: string | null;
  treatment: string | null;
  prevention: string | null;
  created_at: string;
}

const SEVERITY_BADGE: Record<string, string> = {
  low: 'bg-emerald-100 text-emerald-800',
  moderate: 'bg-amber-100 text-amber-800',
  high: 'bg-red-100 text-red-800',
};

export function ScansView() {
  const [scans, setScans] = useState<ScanItem[]>([]);
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cropId, setCropId] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [notes, setNotes] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadInitial() {
      try {
        const [scansData, cropsData] = await Promise.all([
          apiRequest<{ scans: ScanItem[] }>('/api/scans'),
          apiRequest<{ crops: Crop[] }>('/api/crops'),
        ]);
        setScans(scansData.scans);
        setCrops(cropsData.crops);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load scans');
      } finally {
        setLoading(false);
      }
    }
    loadInitial();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!symptoms.trim() && !notes.trim() && !imageUrl.trim()) {
      setError('Please enter symptoms, notes, or an image URL.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const data = await apiRequest<{ scan: ScanItem }>('/api/scans', {
        method: 'POST',
        body: JSON.stringify({
          crop_id: cropId ? Number(cropId) : undefined,
          symptoms: symptoms.trim() || undefined,
          notes: notes.trim() || undefined,
          image_url: imageUrl.trim() || undefined,
        }),
      });
      setScans((prev) => [data.scan, ...prev]);
      setCropId('');
      setSymptoms('');
      setNotes('');
      setImageUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run scan');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(scanId: number) {
    try {
      setError(null);
      await apiRequest(`/api/scans/${scanId}`, { method: 'DELETE' });
      setScans((prev) => prev.filter((s) => s.id !== scanId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete scan');
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <ScanSearch className="h-5 w-5 text-emerald-600" />
          <span>New Crop Health Scan</span>
        </h2>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={cropId}
              onChange={(e) => setCropId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            >
              <option value="">Select Crop (optional)</option>
              {crops.map((crop) => (
                <option key={crop.id} value={crop.id}>
                  {crop.name}
                  {crop.variety ? ` (${crop.variety})` : ''}
                </option>
              ))}
            </select>

            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Leaf image URL (optional)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <input
            type="text"
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder="Observed symptoms (e.g. orange rust spots on lower leaves)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />

          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Additional field notes (optional)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition"
          >
            {submitting ? 'Analyzing...' : 'Run AI Diagnosis'}
          </button>
        </form>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Scan History</h2>
        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-6 text-sm text-slate-500">
            Loading scan history...
          </div>
        ) : scans.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-6 text-sm text-slate-500">
            No scans recorded yet. Submit a crop health check above.
          </div>
        ) : (
          scans.map((scan) => {
            const severityClass =
              SEVERITY_BADGE[scan.severity || 'moderate'] || 'bg-slate-100 text-slate-700';
            return (
              <div
                key={scan.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-semibold text-slate-900">
                        {scan.disease_name || 'Diagnosis Pending'}
                      </h3>
                      {scan.severity && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${severityClass}`}
                        >
                          {scan.severity} severity
                        </span>
                      )}
                      {typeof scan.confidence === 'number' && (
                        <span className="text-xs text-slate-500">
                          {Math.round(scan.confidence * 100)}% confidence
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {scan.crop_name ? `Crop: ${scan.crop_name} • ` : ''}
                      {new Date(scan.created_at).toLocaleString()}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(scan.id)}
                    title="Delete scan"
                    className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {scan.symptoms && (
                  <p className="text-sm text-slate-700">
                    <span className="font-medium text-slate-900">Symptoms:</span> {scan.symptoms}
                  </p>
                )}
                {scan.treatment && (
                  <p className="text-sm text-slate-700">
                    <span className="font-medium text-slate-900">Treatment:</span> {scan.treatment}
                  </p>
                )}
                {scan.prevention && (
                  <p className="text-sm text-slate-700">
                    <span className="font-medium text-slate-900">Prevention:</span>{' '}
                    {scan.prevention}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
