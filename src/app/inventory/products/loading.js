export default function ProductsLoading() {
  return (
    <div className="products-page">

      <div className="products-heading">
        <div>
          <div className="products-breadcrumb">
            Inventory / Management / Products
          </div>

          <div className="products-skeleton products-title-skeleton" />

          <div className="products-skeleton products-description-skeleton" />
        </div>

        <div className="products-skeleton products-button-skeleton" />
      </div>

      <div className="products-stats">

        {[1, 2, 3].map((item) => (
          <div className="products-stat-card" key={item}>
            <div className="products-skeleton products-stat-skeleton" />
            <div>
              <div className="products-skeleton products-text-skeleton" />
              <div className="products-skeleton products-number-skeleton" />
            </div>
          </div>
        ))}

      </div>

      <div className="products-table-card">

        <div className="products-toolbar">
          <div className="products-skeleton products-search-skeleton" />
        </div>

        <div className="products-table-wrapper">
          <table className="products-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Brand</th>
                <th>Series</th>
                <th>Unit</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <tr key={item}>
                  {Array.from({ length: 8 }).map((_, index) => (
                    <td key={index}>
                      <div className="products-skeleton products-row-skeleton" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

      <style>{`
        .products-skeleton {
          background: linear-gradient(
            90deg,
            #e9edf1 25%,
            #f5f7f9 50%,
            #e9edf1 75%
          );
          background-size: 200% 100%;
          animation: products-loading 1.4s infinite;
          border-radius: 6px;
        }

        .products-title-skeleton {
          width: 260px;
          height: 30px;
          margin: 12px 0;
        }

        .products-description-skeleton {
          width: 340px;
          height: 14px;
        }

        .products-button-skeleton {
          width: 145px;
          height: 42px;
        }

        .products-stat-skeleton {
          width: 45px;
          height: 45px;
          margin-right: 15px;
        }

        .products-text-skeleton {
          width: 100px;
          height: 12px;
          margin-bottom: 10px;
        }

        .products-number-skeleton {
          width: 55px;
          height: 22px;
        }

        .products-search-skeleton {
          width: 350px;
          height: 42px;
        }

        .products-row-skeleton {
          width: 85%;
          height: 16px;
        }

        @keyframes products-loading {
          to {
            background-position: -200% 0;
          }
        }
      `}</style>
    </div>
  );
}