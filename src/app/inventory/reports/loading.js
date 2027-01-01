export default function ReportsLoading() {
  return (
    <div
      className="reports-page"
      aria-busy="true"
      aria-label="Loading reports"
    >
      <div className="reports-header">
        <div>
          <div className="reports-skeleton reports-skeleton-small" />
          <div className="reports-skeleton reports-skeleton-title" />
          <div className="reports-skeleton reports-skeleton-text" />
        </div>
      </div>

      <section className="reports-summary-section">
        <div className="reports-skeleton reports-skeleton-heading" />

        <div className="reports-summary-grid">
          {Array.from({ length: 8 }).map((_, index) => (
            <div className="reports-summary-card" key={index}>
              <div className="reports-skeleton reports-skeleton-icon" />
              <div style={{ flex: 1 }}>
                <div className="reports-skeleton reports-skeleton-text" />
                <div className="reports-skeleton reports-skeleton-value" />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="reports-categories-section">
        <div className="reports-skeleton reports-skeleton-heading" />

        <div className="reports-category-grid">
          {Array.from({ length: 10 }).map((_, index) => (
            <div className="reports-category-card" key={index}>
              <div className="reports-skeleton reports-skeleton-icon" />
              <div className="reports-skeleton reports-skeleton-text" />
              <div className="reports-skeleton reports-skeleton-text" />
            </div>
          ))}
        </div>
      </section>

      <section className="reports-data-section">
        <div className="reports-skeleton reports-skeleton-heading" />
        <div className="reports-skeleton reports-skeleton-table" />
      </section>

      <style>{`
        .reports-skeleton {
          background: linear-gradient(
            90deg,
            #edf1f4 25%,
            #f7f9fa 50%,
            #edf1f4 75%
          );
          background-size: 200% 100%;
          animation: reports-skeleton-loading 1.4s infinite;
          border-radius: 7px;
        }

        .reports-skeleton-small {
          width: 130px;
          height: 13px;
          margin-bottom: 15px;
        }

        .reports-skeleton-title {
          width: 260px;
          height: 29px;
          margin-bottom: 12px;
        }

        .reports-skeleton-text {
          width: 75%;
          height: 12px;
          margin-bottom: 9px;
        }

        .reports-skeleton-heading {
          width: 220px;
          height: 22px;
          margin-bottom: 18px;
        }

        .reports-skeleton-icon {
          width: 45px;
          height: 45px;
          flex-shrink: 0;
        }

        .reports-skeleton-value {
          width: 90px;
          height: 20px;
          margin-top: 8px;
        }

        .reports-skeleton-table {
          width: 100%;
          height: 180px;
          margin-top: 20px;
        }

        @keyframes reports-skeleton-loading {
          to {
            background-position: -200% 0;
          }
        }
      `}</style>
    </div>
  );
}