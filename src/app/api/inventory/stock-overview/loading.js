export default function StockOverviewLoading() {
  return (
    <div className="stock-overview-page">
      <style>{`
        @keyframes stockOverviewShimmer {
          0% { background-position: 100% 0; }
          100% { background-position: -100% 0; }
        }

        .stock-skeleton {
          background: linear-gradient(
            90deg,
            #edf1f5 25%,
            #f7f9fb 50%,
            #edf1f5 75%
          );
          background-size: 200% 100%;
          animation: stockOverviewShimmer 1.5s infinite;
          border-radius: 8px;
        }

        .stock-skeleton-heading {
          height: 30px;
          width: 220px;
          margin-bottom: 12px;
        }

        .stock-skeleton-text {
          height: 14px;
          width: 300px;
        }

        .stock-skeleton-card {
          height: 140px;
          border-radius: 12px;
        }

        .stock-skeleton-panel {
          height: 330px;
          border-radius: 12px;
        }

        .stock-skeleton-table {
          height: 300px;
          border-radius: 12px;
        }

        @media (max-width: 768px) {
          .stock-skeleton-text {
            width: 220px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .stock-skeleton {
            animation: none;
          }
        }
      `}</style>

      <div className="stock-overview-heading">
        <div>
          <div
            className="stock-skeleton"
            style={{
              width: 180,
              height: 13,
              marginBottom: 18,
            }}
          />

          <div className="stock-skeleton stock-skeleton-heading" />

          <div className="stock-skeleton stock-skeleton-text" />
        </div>

        <div
          className="stock-skeleton"
          style={{
            width: 110,
            height: 40,
          }}
        />
      </div>

      <div className="stock-summary-grid">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            className="stock-skeleton stock-skeleton-card"
            key={index}
          />
        ))}
      </div>

      <div className="stock-overview-small-stats">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            className="stock-skeleton"
            style={{ height: 75 }}
            key={index}
          />
        ))}
      </div>

      <div className="stock-overview-grid">
        <div className="stock-skeleton stock-skeleton-panel" />
        <div className="stock-skeleton stock-skeleton-panel" />
      </div>

      <div className="stock-skeleton stock-skeleton-table" />

      <div
        className="stock-skeleton stock-skeleton-table"
        style={{ marginTop: 24 }}
      />
    </div>
  );
}