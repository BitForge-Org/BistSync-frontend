import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { getTenantContext } from '../../utils/tenant';

export default function TenantMenuPage() {
  const { slug: paramSlug } = useParams();
  const { slug: hostSlug } = getTenantContext();
  const slug = paramSlug || hostSlug;

  const [cafe, setCafe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      setError('No cafe slug provided.');
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    axiosClient
      .get(`/public/cafe-by-slug/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (active) setCafe(res.data);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.error || 'Cafe not found or inactive.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] text-sm text-slate-500">
        Loading {slug}...
      </div>
    );
  }

  if (error || !cafe) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] p-4">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-4 shadow-sm">
          <h1 className="text-xl font-extrabold text-slate-900">Cafe Not Found</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            We couldn&apos;t find a cafe at{' '}
            <span className="font-mono font-semibold text-slate-800">
              {slug ? `${slug}.tabcore.tech` : 'this URL'}
            </span>
            . Please check the URL or scan the QR code on your table again.
          </p>
          <a
            href="https://tabcore.tech"
            className="inline-flex items-center justify-center rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition"
          >
            Back to Tabcore
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] p-4">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-3 shadow-sm">
        {cafe.logoUrl && (
          <img
            src={cafe.logoUrl}
            alt={cafe.name}
            className="h-16 w-16 mx-auto rounded-2xl object-cover border border-slate-200"
          />
        )}
        <h1 className="text-xl font-extrabold text-slate-900">{cafe.name}</h1>
        <p className="text-sm text-slate-600">
          Scan your table QR code to browse the live menu, place orders, and view your bill.
        </p>
      </div>
    </div>
  );
}
