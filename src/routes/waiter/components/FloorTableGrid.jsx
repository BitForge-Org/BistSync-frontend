import ZoneFloorPlan from '../../manager/components/ZoneFloorPlan';

export default function FloorTableGrid({
  tables,
  zones = [],
  takeawaySessions = [],
  servingItemId = '',
  onMarkServed,
  onOpenMerge,
  onOpenSplit,
  onOpenTransfer,
  onOpenAddOrder,
  onOpenEditOrder,
  onOpenCloseTable,
  onRequestCancelOrder,
  onOpenTakeaway,
  onPrintBill,
}) {
  return (
    <ZoneFloorPlan
      tables={tables}
      zones={zones}
      takeawaySessions={takeawaySessions}
      servingItemId={servingItemId}
      canControlPool={false}
      onMarkServed={onMarkServed}
      onOpenMerge={onOpenMerge}
      onOpenSplit={onOpenSplit}
      onOpenTransfer={onOpenTransfer}
      onOpenAddOrder={onOpenAddOrder}
      onOpenEditOrder={onOpenEditOrder}
      onOpenCloseTable={onOpenCloseTable}
      onRequestCancelOrder={onRequestCancelOrder}
      onOpenTakeaway={onOpenTakeaway}
      onPrintBill={onPrintBill}
    />
  );
}
