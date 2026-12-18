import { useState } from 'react';
import { Upload, Link as LinkIcon, Image as ImageIcon, X } from 'lucide-react';
import { adminApi } from '../../../api/admin.api';
import { resolveAssetUrl } from '../../../utils/assets';
import SafeImage from '../../../components/ui/SafeImage';

export { resolveAssetUrl };

export default function ImageUploader({ label = 'Image', value, onChange }) {
  const [mode, setMode] = useState('upload');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const res = await adminApi.uploadImage(file);
      onChange(res.imageUrl);
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed (max 5MB JPEG/PNG/WebP)');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const previewUrl = resolveAssetUrl(value);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`px-2 py-0.5 rounded-md flex items-center gap-1 transition ${
              mode === 'upload'
                ? 'bg-brand text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Upload className="w-3 h-3" /> Upload
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`px-2 py-0.5 rounded-md flex items-center gap-1 transition ${
              mode === 'url'
                ? 'bg-brand text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <LinkIcon className="w-3 h-3" /> URL
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative w-16 h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0">
          {previewUrl ? (
            <>
              <SafeImage src={value} alt="Preview" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => onChange('')}
                title="Remove image"
                className="absolute top-0.5 right-0.5 rounded-full bg-slate-900/70 p-0.5 text-white hover:bg-slate-900"
              >
                <X className="w-3 h-3" />
              </button>
            </>
          ) : (
            <ImageIcon className="w-6 h-6 text-slate-400" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          {mode === 'upload' ? (
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={handleFileChange}
              className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 dark:file:bg-slate-800 file:text-slate-700 dark:file:text-slate-200 hover:file:opacity-90"
            />
          ) : (
            <input
              type="url"
              value={value || ''}
              onChange={(e) => onChange(e.target.value)}
              placeholder="https://example.com/dish.jpg"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          )}
          {value && !uploading && (
            <p className="text-[11px] text-slate-400 mt-1 truncate">{value}</p>
          )}
          {uploading && <p className="text-xs text-brand mt-1">Uploading image...</p>}
          {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
        </div>
      </div>
    </div>
  );
}
