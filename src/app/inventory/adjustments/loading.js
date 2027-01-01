export default function AdjustmentsLoading() {
  return (
    <div className="adjustments-page">
      <div className="adjustments-heading">
        <div>
          <div className="adjustments-breadcrumb">
            Inventory / Stock Management / Adjustments
          </div>

          <div className="adjustments-skeleton-title" />
          <div className="adjustments-skeleton-description" />
        </div>
      </div>

      <div className="adjustments-card">
        <div className="adjustments-skeleton-heading" />
        <div className="adjustments-skeleton-grid">
          {Array.from({ length: 4 }).map((_, index) => (
            <div className="adjustments-skeleton-field" key={index} />
          ))}
        </div>
      </div>

      <div className="adjustments-card">
        <div className="adjustments-skeleton-heading" />
        <div className="adjustments-skeleton-table" />
      </div>

      <div className="adjustments-card">
        <div className="adjustments-skeleton-heading" />
        <div className="adjustments-skeleton-table" />
      </div>

      <style>{`
        .adjustments-skeleton-title,
        .adjustments-skeleton-description,
        .adjustments-skeleton-heading,
        .adjustments-skeleton-field,
        .adjustments-skeleton-table {
          background: linear-gradient(
            90deg,
            #edf0f3 25%,
            #f7f8fa 50%,
            #edf0f3 75%
          );
          background-size: 200% 100%;
          animation: adjustments-loading 1.4s infinite;
          border-radius: 8px;
        }

        .adjustments-skeleton-title {
          width: 260px;
          height: 32px;
          margin-top: 12px;
        }

        .adjustments-skeleton-description {
          width: 420px;
          max-width: 100%;
          height: 14px;
          margin-top: 12px;
        }

        .adjustments-skeleton-heading {
          width: 220px;
          height: 24px;
          margin-bottom: 24px;
        }

        .adjustments-skeleton-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        .adjustments-skeleton-field {
          height: 48px;
        }

        .adjustments-skeleton-table {
          height: 220px;
        }

        @keyframes adjustments-loading {
          to {
            background-position: -200% 0;
          }
        }

        @media (max-width: 768px) {
          .adjustments-skeleton-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}