// Transactional building blocks for the future shared billing backend.
// These functions are deliberately not connected to the production app yet.
export function dayKeyValid(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T00:00:00Z`);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === day;
}

export function validateSale(sale) {
  if (!sale || typeof sale.id !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(sale.id)) throw Error('Invalid bill ID');
  if (!dayKeyValid(sale.day)) throw Error('Invalid day');
  if (typeof sale.customer !== 'string' || !Array.isArray(sale.lines) || !sale.lines.length) throw Error('Invalid bill');
  if (!Number.isSafeInteger(sale.totalPaise) || sale.totalPaise < 0) throw Error('Invalid total');
  const p = sale.payment;
  if (!p || !['cashPaise', 'onlinePaise', 'creditPaise'].every(k => Number.isSafeInteger(p[k]) && p[k] >= 0)) throw Error('Invalid payment');
  if (p.cashPaise + p.onlinePaise + p.creditPaise !== sale.totalPaise) throw Error('Payment must equal total');
  if (p.creditPaise && !sale.customer.trim()) throw Error('Customer name required for udhaar');
  if (!sale.lines.every(x => x && typeof x.name === 'string' && x.name.trim() && Number.isFinite(x.qty) && x.qty > 0 && Number.isSafeInteger(x.pricePaise) && x.pricePaise >= 0)) throw Error('Invalid items');
  const lineTotal = sale.lines.reduce((sum, item) => sum + Math.round(item.qty * item.pricePaise), 0);
  if (!Number.isSafeInteger(lineTotal) || lineTotal !== sale.totalPaise) throw Error('Item total does not match bill total');
}

export function createCoordinator(storage) {
  // storage.transaction serializes changes to the day and its bills atomically.
  async function addSale(sale) {
    validateSale(sale);
    return storage.transaction(sale.day, async tx => {
      const day = await tx.getDay();
      const existing = await tx.getBill(sale.id);
      if (existing) throw Error('Bill already exists');
      if (day?.status === 'closed') throw Error('Day finalized');
      const nextCount = (day?.billCount || 0) + 1;
      const bill = {...sale, sequence: nextCount};
      await tx.putBill(bill);
      await tx.putDay({status:'open', billCount:nextCount, cashPaise:(day?.cashPaise||0)+sale.payment.cashPaise, onlinePaise:(day?.onlinePaise||0)+sale.payment.onlinePaise, creditPaise:(day?.creditPaise||0)+sale.payment.creditPaise});
      return bill;
    });
  }
  async function finalize(day) {
    if (!dayKeyValid(day)) throw Error('Invalid day');
    return storage.transaction(day, async tx => {
      const current = await tx.getDay();
      if (current?.status === 'closed') return current;
      const closed = {...(current || {billCount:0,cashPaise:0,onlinePaise:0,creditPaise:0}), status:'closed'};
      await tx.putDay(closed);
      return closed;
    });
  }
  return {addSale,finalize};
}
