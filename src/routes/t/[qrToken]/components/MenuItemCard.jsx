import { Plus, Zap } from 'lucide-react';
import DietIndicator from '../../../../components/ui/DietIndicator';
import AvailabilityBadge from '../../../../components/ui/AvailabilityBadge';
import Badge from '../../../../components/ui/Badge';
import Button from '../../../../components/ui/Button';

export default function MenuItemCard({ item, onSelect }) {
  const allVariantsOut =
    Array.isArray(item.variants) &&
    item.variants.length > 0 &&
    item.variants.every((v) => v.isAvailable === false);
  const isAvailable = item.isAvailable !== false && !allVariantsOut;
  const defaultVariant =
    item.variants?.find((v) => v.isDefault && v.isAvailable !== false) ||
    item.variants?.find((v) => v.isAvailable !== false) ||
    item.variants?.find((v) => v.isDefault) ||
    item.variants?.[0] ||
    null;
  const displayPrice = defaultVariant ? defaultVariant.price : item.basePrice;

  return (
    <div
      className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 shadow-sm transition ${
        isAvailable
          ? 'border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900'
          : 'border-rose-200 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-950/15 opacity-65'
      }`}
    >
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <DietIndicator dietType={item.dietType} />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight truncate">
            {item.name}
          </h3>
          {item.requiresKitchen === false && (
            <Badge tone="teal">
              <Zap className="h-2.5 w-2.5 mr-0.5" />
              Direct
            </Badge>
          )}
          <AvailabilityBadge isAvailable={isAvailable} />
        </div>

        {item.description && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {item.description}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-extrabold text-slate-900 dark:text-white">
              ₹{Number(displayPrice).toFixed(0)}
            </span>
            {item.variants?.length > 1 && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {item.variants.map((v) => `${v.name} ₹${Number(v.price).toFixed(0)}`).join(' · ')}
              </span>
            )}
          </div>
        </div>
      </div>

      <Button
        size="sm"
        disabled={!isAvailable}
        onClick={() => onSelect(item)}
        className="shrink-0"
      >
        <Plus className="h-3.5 w-3.5" />
        {isAvailable ? 'Add' : 'Out of Stock'}
      </Button>
    </div>
  );
}
