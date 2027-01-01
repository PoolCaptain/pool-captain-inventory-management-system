export default function WarehouseTransferLoading() {
  return (
    <div className="warehouse-transfer-page">
      <div className="warehouse-transfer-heading">
        <div>
          <div className="warehouse-transfer-breadcrumb">
            Inventory / Warehouse Transfer
          </div>

          <div className="transfer-skeleton-title" />
          <div className="transfer-skeleton-description" />
        </div>
      </div>

      <div className="warehouse-transfer-panel">
        <div className="transfer-skeleton-section-title" />

        <div className="transfer-skeleton-grid">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              className="transfer-skeleton-field"
              key={index}
            />
          ))}
        </div>

        <div className="transfer-skeleton-route" />
      </div>

      <div className="warehouse-transfer-panel">
        <div className="transfer-skeleton-section-title" />

        <div className="transfer-skeleton-grid">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              className="transfer-skeleton-field"
              key={index}
            />
          ))}
        </div>

        <div className="transfer-skeleton-table" />
      </div>

      <style>{`
        .transfer-skeleton-title,
        .transfer-skeleton-description,
        .transfer-skeleton-section-title,
        .transfer-skeleton-field,
        .transfer-skeleton-route,
        .transfer-skeleton-table {
          background: linear-gradient(
            90deg,
            #edf0f3 25%,
            #f7f8fa 50%,
            #edf0f3 75%
          );
          background-size: 200% 100%;
          animation: transfer-loading 1.4s infinite;
          border-radius: 8px;
        }

        .transfer-skeleton-title {
          width: 260px;
          height: 32px;
          margin-top: 12px;
        }

        .transfer-skeleton-description {
          width: 420px;
          max-width: 100%;
          height: 14px;
          margin-top: 12px;
        }

        .transfer-skeleton-section-title {
          width: 200px;
          height: 22px;
          margin-bottom: 24px;
        }

        .transfer-skeleton-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }

        .transfer-skeleton-field {
          height: 48px;
        }

        .transfer-skeleton-route {
          height: 120px;
          margin-top: 24px;
        }

        .transfer-skeleton-table {
          height: 220px;
          margin-top: 24px;
        }

        @keyframes transfer-loading {
          to {
            background-position: -200% 0;
          }
        }

        @media (max-width: 768px) {
          .transfer-skeleton-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}