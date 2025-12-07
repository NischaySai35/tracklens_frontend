import { useState } from 'react';
import { useUser } from '../context/UserContext';
import { callAISuggest } from '../lib/ai';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';

// improved parser: extract up to 3 clear tips and short headings
function parseTips(text: string) {
  const cleanedText = String(text || '').trim();
  if (!cleanedText) return [];

  // split into list items or paragraphs
  let items: string[] = [];
  const lines = cleanedText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

  // prefer numbered or bullet lists
  const listCandidates = lines.filter(l => /^[\d]+\.\s+|^[\-\*•]\s+|^Tip\s*\d+/i.test(l));
  if (listCandidates.length) items = listCandidates;
  else {
    // split by blank lines into paragraphs
    items = cleanedText.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  }

  // normalize: remove numbering/labels and limit to 3
  items = items
    .map(l =>
      l
        .replace(/^[\d]+\.\s*/, '')
        .replace(/^Tip\s*\d+[:\)\.-]*\s*/i, '')
        .replace(/^[-•*]\s*/, '')
        .trim()
    )
    .slice(0, 3);

  // build user-friendly heading + short body
  const tips = items.map(it => {
    // remove surrounding markdown bold/italic for heading detection but keep markdown in body
    const plain = it.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1').trim();

    // try extract category phrase: "on X", "for X", "in X", "spent on X"
    const catMatch = plain.match(/(?:on|for|in|spent on|spending on)\s+("?)([A-Za-z0-9 &\-]+)\1/i)
      || plain.match(/"(.*?)"/) // quoted category
      || plain.match(/([A-Z][a-z]{2,}\s?(?:Activities|Expenses|Spending|Groceries|Food|Clothing|Shopping))/i);

    const category = catMatch ? (catMatch[2] || catMatch[1] || catMatch[0]) : null;

    let heading = '';
    if (category) {
      heading = `Reduce spending on ${category}`.replace(/\s+/g, ' ').trim();
    } else {
      // create short imperative heading from first 3 words or verb phrase
      const first = plain.split(/[.?!]/)[0].split(/\s+/).slice(0, 6).join(' ');
      heading = first.endsWith('.') ? first : first;
      if (!/^(Reduce|Cut|Limit|Investigate|Track|Avoid)/i.test(heading)) {
        heading = `Reduce ${heading}`;
      }
    }

    // short body: take 1-2 sentences from item, keep markdown intact for rendering
    const sentences = it.split(/[.?!]\s+/).map(s => s.trim()).filter(Boolean);
    const body = (sentences.slice(0, 2).join('. ') + (sentences.length ? '.' : '')).trim();

    return { heading, body };
  });

  return tips;
}

export function AIPage() {
  const { currentUser } = useUser();
  const [loading, setLoading] = useState(false);
  const [tips, setTips] = useState<{ heading: string; body: string }[]>([]);
  const [full, setFull] = useState("");

  const runAnalysis = async () => {
    if (!currentUser) return;

    setLoading(true);
    try {
      const res = await callAISuggest({ userId: currentUser.id });
      const text = res?.message || "";

      setFull(text);
      setTips(parseTips(text));
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser) return null;

  return (
    <div className="flex-1 p-6">
      <div className="max-w-4xl mx-auto space-y-6">

        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">AI Tips & Insights</h2>
            <p className="text-sm text-slate-500">Short, actionable suggestions based on your recent transactions.</p>
          </div>

          <button
            onClick={runAnalysis}
            disabled={loading}
            className="px-4 py-2 bg-emerald-500 text-white rounded shadow hover:bg-emerald-600 disabled:opacity-50"
          >
            {loading ? "Analyzing..." : "Get AI Suggestions"}
          </button>
        </div>

        {/* --- TOP 3 CARDS --- */}
        {tips.length > 0 && (
          <div className="grid gap-4 md:grid-cols-3">
            {tips.map((tip, i) => (
              <div key={i} className="p-4 rounded-lg bg-white border shadow-sm">
                <h3 className="font-semibold text-emerald-700 text-lg flex items-center gap-2">
                  <span className="text-xl">{['🔥','🔎','💡'][i % 3]}</span>
                  {tip.heading}
                </h3>
                <div className="text-sm text-slate-600 mt-2">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeRaw, rehypeSanitize]}
                  >
                    {tip.body}
                  </ReactMarkdown>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* --- FULL ANALYSIS (render markdown properly) --- */}
        {full && (
          <div className="bg-white p-4 border rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-800">Full Analysis</h3>
              <span className="text-sm text-slate-500">Detailed</span>
            </div>

            <div className="prose max-w-none mt-3 text-slate-700">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw, rehypeSanitize]}
              >
                {full}
              </ReactMarkdown>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
