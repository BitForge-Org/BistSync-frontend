import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { ordersApi } from '../../api/orders.api';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

const WIDTH_CLASS = {
  THERMAL_58MM: 'w-[58mm] text-[10px]',
  THERMAL_80MM: 'w-[80mm] text-xs',
  A4: 'w-full max-w-xl text-sm',
};

export default function BillReceiptPrintModal({
  sessionId,
  autoTriggerPrint = false,
  onClose,
}) {
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sessionId) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    ordersApi
      .getSessionReceipt(sessionId)
      .then((data) => {
        if (!active) return;
        setReceipt(data);
        if (autoTriggerPrint) {
          setTimeout(() => window.print(), 300);
        }
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error || 'Failed to load bill receipt');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sessionId, autoTriggerPrint]);

  if (!sessionId) return null;

  const paperWidth = receipt?.cafe?.printerPaperWidth || 'THERMAL_80MM';

  return (
    <Modal open={Boolean(sessionId)} onClose={onClose} title="Print Customer Bill" maxWidth="max-w-2xl">
      <style>{`
        @media print {
          @page { margin: 0; }
          body * { visibility: hidden !important; }
          #printable-bill-area, #printable-bill-area * { visibility: visible !important; }
          #printable-bill-area {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            background: #ffffff !important;
            color: #000000 !important;
            padding: 8px !important;
            box-shadow: none !important;
            border: none !important;
          }
        }
      `}</style>

      {loading ? (
        <div className="py-10 text-center text-xs text-slate-500">Preparing bill receipt...</div>
      ) : error ? (
        <div className="p-3 rounded-xl bg-red-50 text-red-600 text-xs">{error}</div>
      ) : (
        receipt && (
          <div className="space-y-4">
            <div className="bg-slate-100 dark:bg-slate-800/70 p-4 rounded-2xl flex justify-center overflow-x-auto max-h-[75vh] overflow-y-auto print:max-h-none print:overflow-visible">
              <div
                id="printable-bill-area"
                className={`bg-white text-black font-mono p-4 rounded-lg shadow-sm border border-slate-200 space-y-2.5 ${
                  WIDTH_CLASS[paperWidth] || WIDTH_CLASS.THERMAL_80MM
                }`}
              >
                {/* Cafe Header */}
                <div className="text-center border-b border-dashed border-gray-400 pb-2 space-y-0.5">
                  <div className="font-bold text-sm uppercase">{receipt.cafe.name}</div>
                  {receipt.cafe.address && <div>{receipt.cafe.address}</div>}
                  {receipt.cafe.contactPhone && <div>Ph: {receipt.cafe.contactPhone}</div>}
                  {receipt.cafe.gstin && <div>GSTIN: {receipt.cafe.gstin}</div>}
                  {receipt.cafe.printerHeaderText && (
                    <div className="italic pt-0.5">{receipt.cafe.printerHeaderText}</div>
                  )}
                </div>

                {/* Bill Metadata */}
                <div className="border-b border-dashed border-gray-400 pb-2 space-y-0.5">
                  <div className="flex justify-between gap-2">
                    <span>Bill: {receipt.receiptNumber}</span>
                    <span>{receipt.isClosed ? 'TAX INVOICE' : 'PRO-FORMA'}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>
                      {receipt.isTakeaway ? 'Takeaway' : 'Table'}:{' '}
                      {receipt.tableCode || receipt.takeawayCode || 'N/A'}
                    </span>
                    <span>
                      {new Date(receipt.printedAt || Date.now()).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  {receipt.customer && (
                    <div>
                      Guest: {receipt.customer.name} ({receipt.customer.phone})
                    </div>
                  )}
                </div>

                {/* Food & Drinks Line Items */}
                {receipt.items?.length > 0 && (
                  <div className="border-b border-dashed border-gray-400 pb-2 space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>ITEM</span>
                      <span>AMT</span>
                    </div>
                    {receipt.items.map((item) => (
                      <div key={item.id} className="space-y-0.5">
                        <div className="flex justify-between gap-2">
                          <span>
                            {item.quantity}x {item.name}
                            {item.variantName ? ` (${item.variantName})` : ''}
                          </span>
                          <span>₹{Number(item.lineTotal).toFixed(2)}</span>
                        </div>
                        {item.addons?.length > 0 && (
                          <div className="pl-2 text-[9px] text-gray-600">
                            + {item.addons.map((a) => a.name).join(', ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Pool Table Charges */}
                {receipt.poolLogs?.length > 0 && (
                  <div className="border-b border-dashed border-gray-400 pb-2 space-y-1">
                    <div className="font-bold">POOL TABLE USAGE</div>
                    {receipt.poolLogs.map((pl) => (
                      <div key={pl.id} className="flex justify-between gap-2">
                        <span>
                          {pl.billingMode} ({pl.actualMinsUsed || pl.allocatedMins}m)
                        </span>
                        <span>
                          {Number(pl.billedAmount) > 0
                            ? `₹${Number(pl.billedAmount).toFixed(2)}`
                            : 'Wallet'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Totals */}
                <div className="space-y-0.5 pt-0.5">
                  <div className="flex justify-between">
                    <span>Food Subtotal</span>
                    <span>₹{Number(receipt.totals.foodSubtotal || 0).toFixed(2)}</span>
                  </div>
                  {Number(receipt.totals.poolTotal || 0) > 0 && (
                    <div className="flex justify-between">
                      <span>Pool Table Charge</span>
                      <span>₹{Number(receipt.totals.poolTotal).toFixed(2)}</span>
                    </div>
                  )}
                  {Number(receipt.totals.taxAmount || 0) > 0 && (
                    <>
                      <div className="flex justify-between">
                        <span>CGST</span>
                        <span>₹{Number(receipt.totals.cgstAmount || 0).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>SGST</span>
                        <span>₹{Number(receipt.totals.sgstAmount || 0).toFixed(2)}</span>
                      </div>
                    </>
                  )}
                  {Number(receipt.totals.discountAmount || 0) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount</span>
                      <span>-₹{Number(receipt.totals.discountAmount).toFixed(2)}</span>
                    </div>
                  )}
                  {Number(receipt.totals.loyaltyDiscountAmount || 0) > 0 && (
                    <div className="flex justify-between text-indigo-700">
                      <span>Loyalty Redeemed</span>
                      <span>-₹{Number(receipt.totals.loyaltyDiscountAmount).toFixed(2)}</span>
                    </div>
                  )}
                  {Number(receipt.totals.roundOffAmount || 0) !== 0 && (
                    <div className="flex justify-between">
                      <span>Round-Off</span>
                      <span>
                        {Number(receipt.totals.roundOffAmount) > 0
                          ? `+₹${Number(receipt.totals.roundOffAmount).toFixed(2)}`
                          : `-₹${Math.abs(Number(receipt.totals.roundOffAmount)).toFixed(2)}`}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-sm border-t border-dashed border-gray-400 pt-1 mt-1">
                    <span>GRAND TOTAL</span>
                    <span>₹{Number(receipt.totals.grandTotal || 0).toFixed(2)}</span>
                  </div>
                  {receipt.totals.paymentMethod && (
                    <div className="flex justify-between pt-0.5">
                      <span>Paid via</span>
                      <span>{receipt.totals.paymentMethod}</span>
                    </div>
                  )}
                </div>

                {/* Scannable UPI QR with Bill No Comment */}
                {receipt.upiQrDataUrl && Number(receipt.totals.grandTotal || 0) > 0 && (
                  <div className="text-center border-t border-dashed border-gray-400 pt-2 space-y-1">
                    <div className="font-bold text-[10px] uppercase">
                      {receipt.isClosed ? 'Bill Payment Reference QR' : 'Scan to Pay via UPI'}
                    </div>
                    <img
                      src={receipt.upiQrDataUrl}
                      alt="UPI Bill QR"
                      className="w-28 h-28 mx-auto border border-gray-300 bg-white p-1"
                    />
                    <div className="text-[9px] text-gray-700">
                      UPI: {receipt.cafe.upiId} · ₹{Number(receipt.totals.grandTotal).toFixed(2)}
                    </div>
                    <div className="text-[9px] text-gray-600">
                      Comment: Bill {receipt.receiptNumber}
                    </div>
                  </div>
                )}

                {/* Footer & Bill Provider */}
                <div className="text-center border-t border-dashed border-gray-400 pt-2 space-y-1 text-[10px]">
                  <div>{receipt.cafe.printerFooterText || 'Thank you! Visit again.'}</div>
                  <div className="text-[9px] font-semibold tracking-wide text-gray-500">
                    Powered by TabCore • tabcore.tech
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={onClose}>
                Close
              </Button>
              <Button type="button" onClick={() => window.print()}>
                <Printer className="w-4 h-4 mr-1.5" /> Print Bill ({paperWidth.replace('THERMAL_', '')})
              </Button>
            </div>
          </div>
        )
      )}
    </Modal>
  );
}
