export default function CategoryBrowseLoading() {
  return (
    <div className="browse-page">
      <style>{`
        .browse-skeleton {
          background: #e8edf2;
          border-radius: 8px;
          animation: browse-pulse 1.5s ease-in-out infinite;
        }

        .browse-skeleton-heading {
          width: 280px;
          height: 32px;
          margin: 18px 0 12px;
        }

        .browse-skeleton-text {
          width: 360px;
          max-width: 100%;
          height: 14px;
        }

        .browse-skeleton-card {
          height: 105px;
          border-radius: 12px;
        }

        .browse-skeleton-stat {
          height: 90px;
          border-radius: 12px;
        }

        .browse-skeleton-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
          margin: 25px 0;
        }

        .browse-skeleton-groups {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
          margin-top: 25px;
        }

        @keyframes browse-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.45; }
        }

        @media (max-width: 900px) {
          .browse-skeleton-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .browse-skeleton-groups {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .browse-skeleton-grid,
          .browse-skeleton-groups {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="browse-heading">
        <div>
          <div className="browse-skeleton browse-skeleton-text" />

          <div className="browse-skeleton browse-skeleton-heading" />

          <div className="browse-skeleton browse-skeleton-text" />
        </div>

        <div
          className="browse-skeleton"
          style={{ width: 130, height: 42 }}
        />
      </div>

      <div className="browse-skeleton-grid">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="browse-skeleton browse-skeleton-stat"
          />
        ))}
      </div>

      <div className="browse-content">
        <div className="browse-skeleton browse-skeleton-heading" />

        <div className="browse-skeleton-groups">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="browse-skeleton browse-skeleton-card"
            />
          ))}
        </div>
      </div>
    </div>
  );
}