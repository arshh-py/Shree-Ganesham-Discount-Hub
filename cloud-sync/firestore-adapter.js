// Adapter for Firebase's modular Firestore SDK. Not connected to the app yet.
// The owner UID comes from authenticated Firebase Auth, never user input.
export function firestoreStorage(db, uid, {doc, runTransaction}) {
  if (typeof uid !== 'string' || !uid) throw Error('Sign in required');
  return {
    transaction(day, operation) {
      const dayRef = doc(db, 'shops', uid, 'days', day);
      return runTransaction(db, async transaction => {
        const pending = [];
        const result = await operation({
          async getDay() {
            const snapshot = await transaction.get(dayRef);
            return snapshot.exists() ? snapshot.data() : undefined;
          },
          async getBill(id) {
            const snapshot = await transaction.get(doc(db, 'shops', uid, 'days', day, 'bills', id));
            return snapshot.exists() ? snapshot.data() : undefined;
          },
          async putBill(bill) { pending.push([doc(db, 'shops', uid, 'days', day, 'bills', bill.id), bill]); },
          async putDay(value) { pending.push([dayRef, value]); },
        });
        for (const [ref, value] of pending) transaction.set(ref, value);
        return result;
      });
    },
  };
}
