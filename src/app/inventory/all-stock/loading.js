import "./all-stock.css";

export default function AllStockLoading() {
  return (
    <div className="all-stock-page">
      <div className="all-stock-header">
        <div className="all-stock-heading">
          <div className="all-stock-heading-icon">
            <span />
          </div>

          <div>
            <h1>All Product Stock</h1>
            <p>Loading product inventory...</p>
          </div>
        </div>
      </div>

      <div className="all-stock-summary">
        {[1, 2, 3, 4].map((item) => (
          <div
            className="all-stock-summary-card"
            key={item}
          >
            <div className="all-stock-summary-icon blue" />

            <div>
              <span>Loading...</span>
              <strong>---</strong>
            </div>
          </div>
        ))}
      </div>

      <div className="all-stock-results">
        <div className="all-stock-results-header">
          <div>
            <h2>Product Inventory</h2>
            <p>Preparing stock information...</p>
          </div>
        </div>

        <div className="all-stock-message">
          Loading product inventory...
        </div>
      </div>
    </div>
  );
}