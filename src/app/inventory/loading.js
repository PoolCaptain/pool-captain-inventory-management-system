export default function InventoryLoading() {
  return (
    <>
      <style>{`
        @keyframes inventoryShimmer {
          0% {
            background-position: -1000px 0;
          }
          100% {
            background-position: 1000px 0;
          }
        }

        .inventory-skeleton {
          background: linear-gradient(
            90deg,
            #edf1f5 25%,
            #f7f9fb 50%,
            #edf1f5 75%
          );
          background-size: 1000px 100%;
          animation: inventoryShimmer 1.8s infinite linear;
          border-radius: 8px;
        }

        .inventory-loading-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 20px;
          margin-bottom: 25px;
        }

        .inventory-loading-movement {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
          margin-bottom: 25px;
        }

        .inventory-loading-card {
          background: #fff;
          border: 1px solid #e9edf2;
          border-radius: 14px;
          padding: 22px;
          min-height: 145px;
        }

        .inventory-loading-table {
          background: #fff;
          border: 1px solid #e9edf2;
          border-radius: 14px;
          padding: 24px;
          overflow: hidden;
        }

        .inventory-loading-row {
          display: grid;
          grid-template-columns: 1.5fr 1fr 1fr 1fr;
          gap: 20px;
          padding: 18px 0;
          border-bottom: 1px solid #f0f2f5;
        }

        @media (max-width: 1000px) {
          .inventory-loading-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 650px) {
          .inventory-loading-grid,
          .inventory-loading-movement {
            grid-template-columns: 1fr;
            gap: 12px;
          }

          .inventory-loading-card {
            min-height: 125px;
          }

          .inventory-loading-row {
            grid-template-columns: 1fr 1fr;
            gap: 12px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .inventory-skeleton {
            animation: none;
          }
        }
      `}</style>

      <div className="inventory-dashboard-loading">
        {/* Page heading */}
        <div style={{ marginBottom: 28 }}>
          <div
            className="inventory-skeleton"
            style={{ width: 220, height: 30, marginBottom: 12 }}
          />

          <div
            className="inventory-skeleton"
            style={{ width: 310, height: 14 }}
          />
        </div>

        {/* Main statistics */}
        <div className="inventory-loading-grid">
          {Array.from({ length: 4 }).map((_, index) => (
            <div className="inventory-loading-card" key={index}>
              <div
                className="inventory-skeleton"
                style={{ width: 115, height: 13, marginBottom: 25 }}
              />

              <div
                className="inventory-skeleton"
                style={{ width: 95, height: 30, marginBottom: 14 }}
              />

              <div
                className="inventory-skeleton"
                style={{ width: 145, height: 11 }}
              />
            </div>
          ))}
        </div>

        {/* Stock movement statistics */}
        <div className="inventory-loading-movement">
          {Array.from({ length: 3 }).map((_, index) => (
            <div className="inventory-loading-card" key={index}>
              <div
                className="inventory-skeleton"
                style={{ width: 140, height: 13, marginBottom: 25 }}
              />

              <div
                className="inventory-skeleton"
                style={{ width: 75, height: 30, marginBottom: 14 }}
              />

              <div
                className="inventory-skeleton"
                style={{ width: 110, height: 11 }}
              />
            </div>
          ))}
        </div>

        {/* Categories and recent activity */}
        <div className="inventory-loading-table">
          <div
            className="inventory-skeleton"
            style={{ width: 190, height: 21, marginBottom: 25 }}
          />

          {Array.from({ length: 5 }).map((_, index) => (
            <div className="inventory-loading-row" key={index}>
              {Array.from({ length: 4 }).map((_, column) => (
                <div
                  className="inventory-skeleton"
                  key={column}
                  style={{
                    height: 14,
                    width: column === 0 ? "85%" : "65%",
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}