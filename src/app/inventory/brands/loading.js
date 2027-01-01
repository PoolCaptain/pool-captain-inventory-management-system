export default function BrandsLoading() {
  return (
    <div style={{ padding: "24px" }}>
      <div style={skeleton(220, 28)} />
      <div style={{ ...skeleton(300, 14), marginTop: 12 }} />

      <div style={grid}>
        {[1, 2, 3].map((item) => (
          <div key={item} style={skeleton("100%", 90)} />
        ))}
      </div>

      <div style={{ ...skeleton("100%", 48), marginTop: 28 }} />

      {[1, 2, 3, 4, 5, 6].map((item) => (
        <div key={item} style={{ ...skeleton("100%", 58), marginTop: 10 }} />
      ))}
    </div>
  );
}

const skeleton = (width, height) => ({
  width,
  height,
  background: "#e5e7eb",
  borderRadius: 8,
});

const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
  gap: 16,
  marginTop: 28,
};