export default function VendorsLoading() {
  return (
    <div className="vendors-page">
      <div className="vendors-heading">
        <div>
          <div className="vendors-skeleton-eyebrow" />
          <div className="vendors-skeleton-title" />
          <div className="vendors-skeleton-description" />
        </div>

        <div className="vendors-skeleton-button" />
      </div>

      <div className="vendors-skeleton-stats">
        {Array.from({ length: 4 }).map((_, index) => (
          <div className="vendors-skeleton-card" key={index} />
        ))}
      </div>

      <div className="vendors-table-card">
        <div className="vendors-skeleton-table-heading" />
        <div className="vendors-skeleton-table" />
      </div>

      <style>{`
        .vendors-skeleton-eyebrow,
        .vendors-skeleton-title,
        .vendors-skeleton-description,
        .vendors-skeleton-button,
        .vendors-skeleton-card,
        .vendors-skeleton-table-heading,
        .vendors-skeleton-table {
          background: linear-gradient(
            90deg,
            #edf0f3 25%,
            #f7f8fa 50%,
            #edf0f3 75%
          );
          background-size: 200% 100%;
          animation: vendors-loading 1.4s infinite;
          border-radius: 8px;
        }

        .vendors-skeleton-eyebrow {
          width: 150px;
          height: 12px;
          margin-bottom: 14px;
        }

        .vendors-skeleton-title {
          width: 260px;
          height: 32px;
        }

        .vendors-skeleton-description {
          width: 380px;
          max-width: 100%;
          height: 14px;
          margin-top: 12px;
        }

        .vendors-skeleton-button {
          width: 170px;
          height: 44px;
        }

        .vendors-skeleton-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 24px;
        }

        .vendors-skeleton-card {
          height: 110px;
        }

        .vendors-skeleton-table-heading {
          height: 45px;
          margin-bottom: 24px;
        }

        .vendors-skeleton-table {
          height: 350px;
        }

        @keyframes vendors-loading {
          to {
            background-position: -200% 0;
          }
        }

        @media (max-width: 900px) {
          .vendors-skeleton-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 550px) {
          .vendors-skeleton-stats {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}