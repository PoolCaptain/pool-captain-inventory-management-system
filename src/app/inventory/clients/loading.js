export default function Loading() {
  return (
    <div
      style={{
        padding: "28px",
        minHeight: "70vh",
      }}
    >
      <div
        style={{
          width: "220px",
          height: "30px",
          borderRadius: "7px",
          background: "#e8edf2",
          marginBottom: "14px",
        }}
      />

      <div
        style={{
          width: "340px",
          maxWidth: "80%",
          height: "18px",
          borderRadius: "7px",
          background: "#e8edf2",
          marginBottom: "30px",
        }}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
          gap: "15px",
          marginBottom: "28px",
        }}
      >
        {[1, 2, 3, 4, 5].map((item) => (
          <div
            key={item}
            style={{
              height: "105px",
              borderRadius: "12px",
              background: "#e8edf2",
            }}
          />
        ))}
      </div>

      <div
        style={{
          height: "340px",
          borderRadius: "12px",
          background: "#e8edf2",
        }}
      />
    </div>
  );
}