export default function SettingsLoading() {
  return (
    <div
      className="settings-page"
      aria-busy="true"
      style={{ opacity: 0.7 }}
    >
      <div className="settings-heading">
        <div>
          <div
            style={{
              width: "100px",
              height: "12px",
              background: "#e5eaf0",
              borderRadius: "5px",
              marginBottom: "12px",
            }}
          />

          <div
            style={{
              width: "180px",
              height: "28px",
              background: "#e5eaf0",
              borderRadius: "6px",
              marginBottom: "10px",
            }}
          />

          <div
            style={{
              width: "280px",
              height: "13px",
              background: "#e5eaf0",
              borderRadius: "5px",
            }}
          />
        </div>
      </div>

      <div className="settings-layout">
        <aside className="settings-navigation">
          {Array.from({ length: 7 }, (_, index) => (
            <div
              key={index}
              style={{
                height: "42px",
                background: "#f1f5f9",
                borderRadius: "7px",
                marginBottom: "8px",
              }}
            />
          ))}
        </aside>

        <main className="settings-main">
          <div
            className="settings-card"
            style={{ minHeight: "350px" }}
          >
            <div
              style={{
                width: "220px",
                height: "22px",
                background: "#e5eaf0",
                borderRadius: "5px",
                marginBottom: "12px",
              }}
            />

            <div
              style={{
                width: "320px",
                height: "13px",
                background: "#e5eaf0",
                borderRadius: "5px",
                marginBottom: "30px",
              }}
            />

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: "20px",
              }}
            >
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index}>
                  <div
                    style={{
                      height: "12px",
                      width: "110px",
                      background: "#e5eaf0",
                      borderRadius: "4px",
                      marginBottom: "10px",
                    }}
                  />

                  <div
                    style={{
                      height: "42px",
                      background: "#f1f5f9",
                      borderRadius: "7px",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}