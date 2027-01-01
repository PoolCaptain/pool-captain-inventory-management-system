export default function RolesLoading() {
  return (
    <div className="roles-page">
      <div className="roles-header">
        <div>
          <div
            style={{
              width: "180px",
              height: "28px",
              background: "#e5e7eb",
              borderRadius: "6px",
              marginBottom: "10px",
            }}
          />
          <div
            style={{
              width: "260px",
              height: "14px",
              background: "#e5e7eb",
              borderRadius: "6px",
            }}
          />
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "16px",
          marginTop: "24px",
        }}
      >
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            style={{
              height: "100px",
              background: "#f3f4f6",
              borderRadius: "12px",
            }}
          />
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "20px",
          marginTop: "24px",
        }}
      >
        {[1, 2, 3, 4, 5, 6].map((item) => (
          <div
            key={item}
            style={{
              minHeight: "180px",
              background: "#f3f4f6",
              borderRadius: "12px",
            }}
          />
        ))}
      </div>
    </div>
  );
}