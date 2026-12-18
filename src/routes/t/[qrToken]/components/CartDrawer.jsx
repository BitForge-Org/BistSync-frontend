import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import DietIndicator from '../../../../components/ui/DietIndicator';

export default function CartDrawer({
  cart,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (cart.length === 0) return null;

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.unitTotal * item.quantity, 0);

  const handlePlaceOrder = async () => {
    setError('');
    setSubmitting(true);
    try {
      await onPlaceOrder();
      setDrawerOpen(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not submit order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="fixed bottom-4 left-0 right-0 z-40 px-4">
        <div className="max-w-2xl mx-auto">
          <button
            type="button"
            onClick={() => {
              setError('');
              setDrawerOpen(true);
            }}
            className="w-full rounded-2xl bg-brand text-white px-4 py-3.5 shadow-xl flex items-center justify-between gap-3 hover:opacity-95 transition"
          >
            <div className="flex items-center gap-2.5 text-sm font-semibold">
              <ShoppingBag className="h-5 w-5" />
              <span>
                {totalItems} {totalItems === 1 ? 'item' : 'items'} in Cart
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm font-bold">
              <span>₹{cartSubtotal.toFixed(0)}</span>
              <span className="rounded-lg bg-white/20 px-2.5 py-1 text-xs">Review &amp; Order</span>
            </div>
          </button>
        </div>
      </div>

      <Modal
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={`Review Your Order (${totalItems} items)`}
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/50 px-3 py-2 text-xs text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="max-h-[50vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 pr-1">
            {cart.map((line) => (
              <div key={line.cartKey} className="py-3 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <DietIndicator dietType={line.dietType} />
                    <span className="text-sm font-semibold truncate">{line.name}</span>
                  </div>
                  {line.variantName && (
                    <div className="text-xs text-slate-500">Variant: {line.variantName}</div>
                  )}
                  {line.addonNames?.length > 0 && (
                    <div className="text-xs text-slate-500">
                      + {line.addonNames.join(', ')}
                    </div>
                  )}
                  {line.notes && (
                    <div className="text-[11px] italic text-slate-500">Note: {line.notes}</div>
                  )}
                  <div className="text-xs font-bold text-brand">
                    ₹{(line.unitTotal * line.quantity).toFixed(0)}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-1 py-0.5">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(line.cartKey, line.quantity - 1)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label="Decrease cart item"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-xs font-bold min-w-[1.25rem] text-center">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(line.cartKey, line.quantity + 1)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label="Increase cart item"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(line.cartKey)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                    aria-label="Remove cart item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-3">
            <div className="flex items-center justify-between text-sm font-bold">
              <span>Order Batch Subtotal</span>
              <span>₹{cartSubtotal.toFixed(2)}</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Your batch will be sent to your table waiter for confirmation. Taxes apply on the live table bill.
            </p>
            <Button
              className="w-full py-3 text-sm font-semibold"
              loading={submitting}
              onClick={handlePlaceOrder}
            >
              Send Order to Table Waiter
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
