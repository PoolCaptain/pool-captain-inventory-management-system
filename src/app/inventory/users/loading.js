export default function UsersLoading() {
  return (
    <div
      style={{
        width: "100%",
        padding: "25px",
      }}
    >
      <div
        style={{
          height: "35px",
          width: "220px",
          background: "#edf1f4",
          borderRadius: "7px",
          marginBottom: "12px",
        }}
      />

      <div
        style={{
          height: "15px",
          width: "320px",
          background: "#edf1f4",
          borderRadius: "5px",
          marginBottom: "30px",
        }}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: "18px",
          marginBottom: "25px",
        }}
      >
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            style={{
              height: "95px",
              background: "#f1f4f6",
              borderRadius: "12px",
            }}
          />
        ))}
      </div>

      <div
        style={{
          height: "400px",
          background: "#f1f4f6",
          borderRadius: "12px",
        }}
      />
    </div>
  );
}