import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

type Row = { file: string; title: string; author: string; licence: string; url: string };

/** Reads public/images/CREDITS.md and shows it as a readable list. */
export default function Credits() {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    fetch('/images/CREDITS.md').then(r => r.text()).then(t => {
      const parsed = t.split('\n').filter(l => l.startsWith('| ') && !l.startsWith('| File') && !l.startsWith('|---')).map(l => {
        const c = l.split('|').map(x => x.trim()).filter(Boolean);
        return { file: c[0], title: c[1], author: c[2], licence: c[3], url: (c[4]?.match(/\((.*)\)/) ?? [])[1] ?? '' };
      });
      setRows(parsed);
    }).catch(() => setRows([]));
  }, []);
  return (
    <div className="app-shell min-h-screen bg-sage px-5 py-10 text-forest">
      <div className="mx-auto max-w-4xl">
        <Link to="/" className="tracked text-xs underline">Back</Link>
        <h1 className="mt-6">Photo credits</h1>
        <p className="mt-3 text-sm">Photos listed below come from Wikimedia Commons under the licences shown; the authors do not endorse this project. All other photos were supplied by the project team.</p>
        {rows === null ? <p className="mt-8 text-sm">Loading...</p> : rows.length === 0 ? <p className="mt-8 text-sm">Credits could not be loaded.</p> : (
          <ul className="mt-8 divide-y divide-forest/20 rounded-[2rem] bg-cream p-6 text-sm">
            {rows.map(r => (
              <li key={r.file} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between">
                <span><b>{r.title}</b><br /><span className="opacity-80">{r.author}</span></span>
                <span className="sm:text-right"><span className="tracked text-xs">{r.licence}</span><br /><a className="underline" href={r.url} target="_blank" rel="noreferrer">Source</a></span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
