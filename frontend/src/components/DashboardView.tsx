import { useEffect, useState } from 'react';
import { Wheat, ScanSearch, BookOpen, ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { NavTab } from './Layout';

interface DashboardViewProps {
  onNavigate: (tab: NavTab) => void;
}

export function DashboardView({ onNavigate }: DashboardViewProps) {
  const { user } = useAuth();
  const [counts, setCounts] = useState({ crops: 0, scans: 0, documents: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadSummary() {
      try {
        const [cropsRes, scansRes, docsRes] = await Promise.all([
          apiRequest<{ crops: unknown[] }>('/api/crops'),
          apiRequest<{ scans: unknown[] }>('/api/scans'),
          apiRequest<{ documents: unknown[] }>('/api/knowledge/documents'),
        ]);
        if (active) {
          setCounts({
            crops: cropsRes.crops.length,
            scans: scansRes.scans.length,
            documents: docsRes.documents.length,
          });
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load dashboard');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadSummary();
    return () => {
      active = false;
    };
  }, []);

  const cards: Array<{
    title: string;
    count: number;
    tab: NavTab;
    action: string;
    icon: typeof Wheat;
    accent: string;
  }> = [
    {
      title: 'Active Crops',
      count: counts.crops,
      tab: 'crops',
      action: 'Manage Crops',
      icon: Wheat,
      accent: 'bg-emerald-50 text-emerald-700',
    },
    {
      title: 'Health Scans',
      count: counts.scans,
      tab: 'scans',
      action: 'Run Crop Scan',
      icon: ScanSearch,
      accent: 'bg-amber-50 text-amber-700',
    },
    {
      title: 'Knowledge Docs',
      count: counts.documents,
      tab: 'knowledge',
      action: 'Search Knowledge',
      icon: BookOpen,
      accent: 'bg-sky-50 text-sky-700',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome back, {user?.name}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Monitor your fields, run AI crop health diagnostics, and search agronomy guides.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map(({ title, count, tab, action, icon: Icon, accent }) => (
          <div
            key={tab}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{title}</p>
                <p className="text-3xl font-bold text-slate-900 mt-2">
                  {loading ? '—' : count}
                </p>
              </div>
              <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate(tab)}
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <span>{action}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
