import { useState } from 'react';
import { useUser } from '../context/UserContext';
import { callAISuggest } from '../lib/ai';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';

function extractTips(text = ''): string[] {
  // try to extract numbered or dash list items, fallback to paragraphs or lines
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const listItems = lines.filter(l =>
    /^[\d]+\.\s+/.test(l) ||
    /^[-•*]\s+/.test(l) ||
    /^[👉🔔⭐🔥]/.test(l) ||
    /^Tip\s*\d+/i.test(l)
  );
  let items = listItems.length ? listItems : text.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  // normalize: remove leading numbers, "Tip X", bullets and strip markdown bold/italics
  items = items.map(l =>
    l
      .replace(/^[\d]+\.\s*/, '')
      .replace(/^Tip\s*\d+[:\)\.-]*\s*/i, '')
      .replace(/^[-•*]\s*/, '')
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/\*(.+?)\*/g, '$1')
      .trim()
  );
  // limit to 3 concise tips
  return items.slice(0, 3);
}

export function AIPage() {
  const { currentUser } = useUser();
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string | null>(null);

  const runAnalysis = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const res = await callAISuggest({ userId: currentUser.id });
      // if AI returns long content, keep it but also show concise tips
      setSuggestions(res?.message || 'No suggestions returned');
    } catch (err) {
      setSuggestions('Failed to get suggestions');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const copySuggestions = async () => {
    if (!suggestions) return;
    try {
      await navigator.clipboard.writeText(suggestions);
    } catch {
      // ignore
    }
  };

  if (!currentUser) return null;

  const tips = extractTips(suggestions || '');

  return (
    <div className="flex-1 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-800">AI Tips & Insights</h2>
            <p className="text-sm text-slate-500 mt-1">
              Quick, actionable suggestions based on your recent transactions.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={runAnalysis}
              disabled={loading}
              className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded shadow hover:opacity-95 disabled:opacity-60"
            >
              {loading ? 'Analyzing...' : 'Get AI Suggestions'}
            </button>
            <button
              onClick={copySuggestions}
              disabled={!suggestions}
              className="px-3 py-2 bg-white border border-slate-200 text-slate-700 rounded text-sm shadow-sm"
              title="Copy suggestions"
            >
              Copy
            </button>
          </div>
        </div>

        {/* Concise colorful tip cards */}
        {suggestions && (
          <div className="grid gap-4">
            <div className="p-4 rounded-lg bg-gradient-to-r from-slate-50 to-white border border-slate-100 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white text-lg font-bold">
                    💡
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-slate-800">Top Actions — Quick & Short</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Below are 3–5 high impact tips. Implement these first to reduce spending and improve savings.
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-1">
                {tips.length ? (
                  tips.map((tip, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3 rounded-lg bg-white border border-slate-100 shadow-sm"
                    >
                      <div className="mt-0.5 text-2xl">
                        {['🔥','🔍','💳'][idx % 3]}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-semibold text-slate-800">
                          {/* no "Tip N" label, show short header */}
                          {['Spend Less','Investigate','Cut Card Fees'][idx % 3]}
                        </div>
                        <div className="text-sm text-slate-600 mt-1">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            rehypePlugins={[rehypeRaw, rehypeSanitize]}
                          >
                            {tip}
                          </ReactMarkdown>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-slate-500">No concise tips available. See full analysis below.</div>
                )}
              </div>
            </div>

            {/* Full AI output rendered as markdown (expandable) */}
            <div className="bg-white p-4 rounded-lg border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-slate-800">Full Analysis</h4>
                <span className="text-xs text-slate-500">Detailed (markdown)</span>
              </div>
              <div className="prose prose-sm max-w-none mt-3 text-slate-700">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeRaw, rehypeSanitize]}
                >
                  {suggestions || 'No analysis available.'}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
