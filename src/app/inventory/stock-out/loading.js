export default function StockOutLoading() {
  return (
    <div className="stock-out-page">
      <style>{`
        .stock-out-skeleton {
          background: #e8edf2;
          border-radius: 8px;
          animation: stock-out-pulse 1.5s ease-in-out infinite;
        }

        .stock-out-skeleton-heading {
          height: 32px;
          width: 230px;
          margin: 12px 0;
        }

        .stock-out-skeleton-text {
          height: 14px;
          width: 320px;
          max-width: 100%;
          margin: 10px 0;
        }

        .stock-out-skeleton-panel {
          background: #fff;
          border: 1px solid #e8edf2;
          border-radius: 12px;
          padding: 24px;
          margin-top: 22px;
        }

        .stock-out-skeleton-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
          margin-top: 24px;
        }

        .stock-out-skeleton-field {
          height: 45px;
          border-radius: 7px;
        }

        .stock-out-skeleton-table {
          height: 220px;
          margin-top: 24px;
          border-radius: 8px;
        }

        @keyframes stock-out-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: .45; }
        }

        @media(max-width: 768px) {
          .stock-out-skeleton-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media(max-width: 500px) {
          .stock-out-skeleton-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="stock-out-heading">
        <div>
          <div className="stock-out-skeleton stock-out-skeleton-text" />
          <div className="stock-out-skeleton stock-out-skeleton-heading" />
          <div className="stock-out-skeleton stock-out-skeleton-text" />
        </div>
      </div>

      {[1, 2].map((section) => (
        <div className="stock-out-skeleton-panel" key={section}>
          <div className="stock-out-skeleton stock-out-skeleton-heading" />

          <div className="stock-out-skeleton-grid">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="stock-out-skeleton stock-out-skeleton-field"
              />
            ))}
          </div>
        </div>
      ))}

      <div className="stock-out-skeleton-panel">
        <div className="stock-out-skeleton stock-out-skeleton-heading" />
        <div className="stock-out-skeleton stock-out-skeleton-table" />
      </div>
    </div>
  );
}