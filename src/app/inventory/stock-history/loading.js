export default function Loading() {
  return (
    <div className="stock-history-page">
      <div className="history-loading" role="status" aria-live="polite">
        Loading stock transaction history...
      </div>
    </div>
  );
}
