import { useEffect, useState, type FormEvent } from 'react';
import { FilePlus2, Search } from 'lucide-react';
import { apiRequest } from '../lib/api';

interface DocumentItem {
  id: number;
  title: string;
  category: string | null;
  created_at: string;
}

interface SearchResult {
  id: number;
  document_id: number;
  title: string;
  category: string | null;
  chunk_index: number;
  content: string;
  keyword_score: number;
  semantic_score: number;
  score: number;
}

export function KnowledgeView() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [content, setContent] = useState('');
  const [savingDoc, setSavingDoc] = useState(false);

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDocs() {
      try {
        const data = await apiRequest<{ documents: DocumentItem[] }>('/api/knowledge/documents');
        setDocuments(data.documents);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load documents');
      }
    }
    loadDocs();
  }, []);

  async function handleAddDocument(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSavingDoc(true);
    setError(null);

    try {
      const data = await apiRequest<{ document: DocumentItem }>('/api/knowledge/documents', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          category: category.trim() || undefined,
          content: content.trim(),
        }),
      });
      setDocuments((prev) => [data.document, ...prev]);
      setTitle('');
      setCategory('');
      setContent('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save document');
    } finally {
      setSavingDoc(false);
    }
  }

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setError(null);

    try {
      const data = await apiRequest<{ results: SearchResult[] }>('/api/knowledge/search', {
        method: 'POST',
        body: JSON.stringify({ query: query.trim(), topK: 5 }),
      });
      setResults(data.results);
      setHasSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Search className="h-5 w-5 text-emerald-600" />
            <span>Hybrid Agronomy Search</span>
          </h2>
          <form onSubmit={handleSearch} className="flex gap-2 mb-5">
            <input
              type="text"
              required
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask about pest control, irrigation, soil..."
              className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={searching}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition"
            >
              {searching ? 'Searching...' : 'Search'}
            </button>
          </form>

          {hasSearched && results.length === 0 ? (
            <p className="text-sm text-slate-500">No matching knowledge chunks found.</p>
          ) : (
            <div className="space-y-3">
              {results.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{item.title}</span>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                      Score {item.score.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{item.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <FilePlus2 className="h-5 w-5 text-emerald-600" />
              <span>Add Knowledge Document</span>
            </h2>
            <form onSubmit={handleAddDocument} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Document title"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Category (e.g. Soil, Pest)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <textarea
                required
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste agronomy guide or field notes..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingDoc}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition"
              >
                {savingDoc ? 'Indexing...' : 'Save & Index Document'}
              </button>
            </form>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <h3 className="text-sm font-semibold text-slate-800 mb-2">
              Saved Documents ({documents.length})
            </h3>
            {documents.length === 0 ? (
              <p className="text-xs text-slate-500">No documents indexed yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                {documents.map((doc) => (
                  <li key={doc.id} className="py-2 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800 truncate pr-3">{doc.title}</span>
                    <span className="text-xs text-slate-500 shrink-0">
                      {doc.category || 'General'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
