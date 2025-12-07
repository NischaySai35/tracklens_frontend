export async function callAISuggest(payload: { userId: string }) {
  const base = import.meta.env.VITE_API_URL || '';
  const res = await fetch(`${base}/ai/suggest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}
