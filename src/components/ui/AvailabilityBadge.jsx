import { CheckCircle2, XCircle } from 'lucide-react';

export default function AvailabilityBadge({ isAvailable, className = '' }) {
  if (isAvailable) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-bold text-[11px] tracking-wide shadow-sm shrink-0 ${className}`}
      >
        <CheckCircle2 className="w-3 h-3 stroke-[2.5]" />
        <span>Available</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-bold text-[11px] tracking-wide shadow-sm shrink-0 ${className}`}
    >
      <XCircle className="w-3 h-3 stroke-[2.5]" />
      <span>Out of Stock</span>
    </span>
  );
}
