export default function CategoriesLoading() {
  return (
    <div style={{ padding: 24 }}>
      <div style={skeleton(240, 28)} />
      <div style={{ ...skeleton(320, 14), marginTop: 12 }} />

      <div style={grid}>
        {[1, 2, 3, 4].map((item) => (
          <div key={item} style={skeleton("100%", 100)} />
        ))}
      </div>

      <div style={{ ...skeleton("100%", 48), marginTop: 28 }} />

      {[1, 2, 3, 4, 5, 6, 7].map((item) => (
        <div key={item} style={{ ...skeleton("100%", 60), marginTop: 10 }} />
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