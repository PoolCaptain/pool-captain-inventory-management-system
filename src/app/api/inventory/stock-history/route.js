import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";
import { requirePermission } from "@/lib/auth/authorization";

import Vendor from "@/models/inventory/Vendor";
import Client from "@/models/inventory/Client";
import Project from "@/models/inventory/Project";
import Product from "@/models/inventory/Product";
import Brand from "@/models/inventory/Brand";
import Series from "@/models/inventory/Series";

import StockTransaction from "@/models/inventory/StockTransaction";
import StockTransactionItem from "@/models/inventory/StockTransactionItem";
import InventoryBalance from "@/models/inventory/InventoryBalance";

import Category from "@/models/inventory/Category";
import Warehouse from "@/models/inventory/Warehouse";

export async function GET(request) {
  try {
    const auth = await requirePermission("transactions", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const actualInventoryBalances = await InventoryBalance.find({})
      .populate({
        path: "product",
        select: "name sku unit category brand series",
        populate: [
          { path: "category", select: "name slug" },
          { path: "brand", select: "name" },
          { path: "series", select: "name" },
        ],
      })
      .populate({
        path: "warehouse",
        select: "name code",
      })
      .lean();

    void Vendor;
    void Client;
    void Project;
    void Product;
    void Brand;
    void Series;

    const { searchParams } = new URL(request.url);

    const categoryId = searchParams.get("category") || "";
    const productId = searchParams.get("product") || "";
    const warehouseId = searchParams.get("warehouse") || "";
    const transactionType = searchParams.get("type") || "";

    const search = (searchParams.get("search") || "")
      .trim()
      .toLowerCase();

    const dateFrom = searchParams.get("dateFrom") || "";
    const dateTo = searchParams.get("dateTo") || "";

    const [categories, warehouses] = await Promise.all([
      Category.find({ status: "ACTIVE" })
        .select("name slug")
        .sort({ name: 1 })
        .lean(),

      Warehouse.find({ status: "active" })
        .select("name code")
        .sort({ name: 1 })
        .lean(),
    ]);

    // --------------------------------------------------
    // HELPERS
    // --------------------------------------------------

    const number = (value) => {
      const result = Number(value || 0);
      return Number.isFinite(result) ? result : 0;
    };

    const getText = (...values) => {
      const value = values.find(
        (item) =>
          item !== undefined &&
          item !== null &&
          String(item).trim() !== ""
      );

      return value ? String(value).trim() : "";
    };

    const getId = (value) => {
      if (!value) return "";

      return String(value._id || value);
    };

    const emptyMovement = () => ({
      received: 0,
      issued: 0,

      reversalIn: 0,
      reversalOut: 0,

      transferIn: 0,
      transferOut: 0,

      adjustmentIn: 0,
      adjustmentOut: 0,
    });

    const getDateRange = () => ({
      from: dateFrom
        ? new Date(`${dateFrom}T00:00:00.000Z`)
        : null,

      to: dateTo
        ? new Date(`${dateTo}T23:59:59.999Z`)
        : null,
    });

    const { from, to } = getDateRange();

    const matchesDate = (dateValue) => {
      const date = new Date(dateValue);

      if (from && date < from) return false;
      if (to && date > to) return false;

      return true;
    };

    // --------------------------------------------------
    // LOAD TRANSACTIONS
    // --------------------------------------------------

    const allTransactions = await StockTransaction.find({
      status: {
        $in: ["POSTED", "REVERSED"],
      },
    })
      .select("-totalAmount")
      .populate("warehouse")
      .populate("destinationWarehouse")
      .populate("vendor")
      .populate("client")
      .populate("project")
      .populate({
        path: "reversalOf",
        select:
          "transactionNumber transactionType warehouse destinationWarehouse transferReference",
        populate: [
          {
            path: "warehouse",
            select: "name code",
          },
          {
            path: "destinationWarehouse",
            select: "name code",
          },
        ],
      })
      .sort({
        transactionDate: 1,
        createdAt: 1,
      })
      .lean();

    // --------------------------------------------------
    // TRANSACTION DETAILS
    // --------------------------------------------------

    function getTransactionDetails(transaction) {
      const vendor = transaction.vendor || {};
      const client = transaction.client || {};
      const project = transaction.project || {};

      const projectName = getText(
        project.projectName,
        project.name,
        project.siteName
      );

      const projectAddress = getText(
        project.address,
        project.siteAddress,
        project.location
      );

      const originalTransfer =
        transaction.transactionType === "REVERSAL" &&
        transaction.reversalOf?.transactionType ===
        "WAREHOUSE_TRANSFER";

      const sourceWarehouse = originalTransfer
        ? transaction.reversalOf.warehouse
        : transaction.warehouse;

      const destinationWarehouse = originalTransfer
        ? transaction.reversalOf.destinationWarehouse
        : transaction.destinationWarehouse;

      return {
        vendorName: getText(
          vendor.companyName,
          vendor.name
        ),

        vendorContactPerson: getText(
          vendor.contactPerson,
          vendor.contactName
        ),

        vendorPhone: getText(
          vendor.phone,
          vendor.mobile,
          vendor.whatsapp
        ),

        clientName: getText(
          client.companyName,
          client.name
        ),

        clientContactPerson: getText(
          client.contactPerson,
          client.contactName
        ),

        clientPhone: getText(
          client.phone,
          client.mobile,
          client.whatsapp
        ),

        clientEmail: getText(client.email),

        projectName,

        siteName: getText(
          project.siteName,
          project.projectName,
          project.name
        ),

        siteAddress: projectAddress,

        receiverName: getText(transaction.receiverName),

        receiverPhone: getText(transaction.receiverPhone),

        issuedTo: getText(transaction.issuedTo),

        destinationAddress: getText(
          transaction.destinationAddress,
          projectAddress
        ),

        deliveryNotes: getText(transaction.deliveryNotes),

        referenceNumber: getText(transaction.referenceNumber),

        purpose: getText(transaction.purpose),

        transactionRemarks: getText(transaction.remarks),

        reversalReason: getText(transaction.reversalReason),

        originalTransactionNumber: getText(
          transaction.reversalOf?.transactionNumber
        ),

        transferReference: getText(
          transaction.transferReference,
          transaction.reversalOf?.transferReference
        ),

        sourceWarehouseName: getText(
          sourceWarehouse?.name
        ),

        destinationWarehouseName: getText(
          destinationWarehouse?.name
        ),

        sourceWarehouseCode: getText(
          sourceWarehouse?.code
        ),

        destinationWarehouseCode: getText(
          destinationWarehouse?.code
        ),

        receiverDetails: [
          getText(transaction.receiverName),
          getText(transaction.receiverPhone),
        ]
          .filter(Boolean)
          .join(" · "),

        dispatchDetails: [
          getText(transaction.issuedTo),
          getText(transaction.deliveryNotes),
        ]
          .filter(Boolean)
          .join(" · "),

        clientDetails: [
          getText(client.companyName, client.name),
          getText(client.contactPerson, client.contactName),
          getText(client.phone, client.mobile, client.whatsapp),
        ]
          .filter(Boolean)
          .join(" · "),
      };
    }

    // --------------------------------------------------
    // LOAD TRANSACTION ITEMS
    // --------------------------------------------------

    const transactionIds = allTransactions.map(
      (transaction) => transaction._id
    );

    const transactionItems = transactionIds.length
      ? await StockTransactionItem.find({
        transaction: {
          $in: transactionIds,
        },
      })
        .select("-unitPrice -total")
        .populate({
          path: "product",
          select: "name sku unit category brand series",
          populate: [
            {
              path: "category",
              select: "name slug",
            },
            {
              path: "brand",
              select: "name",
            },
            {
              path: "series",
              select: "name",
            },
          ],
        })
        .sort({ createdAt: 1 })
        .lean()
      : [];

    const itemsMap = new Map();

    for (const item of transactionItems) {
      const id = getId(item.transaction);

      if (!itemsMap.has(id)) {
        itemsMap.set(id, []);
      }

      itemsMap.get(id).push(item);
    }

    const completeTransactions = allTransactions.map(
      (transaction) => {
        const items =
          itemsMap.get(getId(transaction._id)) || [];

        return {
          ...transaction,

          ...getTransactionDetails(transaction),

          items,

          totalQuantity: items.reduce(
            (sum, item) =>
              sum + number(item.quantity),
            0
          ),

          itemCount: items.length,
        };
      }
    );

    // --------------------------------------------------
    // EFFECTIVE MOVEMENT
    // --------------------------------------------------

    function getEffectiveMovement(
      transaction,
      item,
      movementWarehouseId = ""
    ) {
      const quantity = number(item.quantity);

      const type = transaction.transactionType;

      const sourceId = getId(transaction.warehouse);

      const destinationId = getId(
        transaction.destinationWarehouse
      );

      const original = transaction.reversalOf;

      const originalType = original?.transactionType;

      const originalSourceId = getId(
        original?.warehouse
      );

      const originalDestinationId = getId(
        original?.destinationWarehouse
      );

      // ----------------------------------------------
      // STOCK IN
      // ----------------------------------------------

      if (type === "STOCK_IN") {
        return {
          ...emptyMovement(),
          received: quantity,
        };
      }

      // ----------------------------------------------
      // STOCK OUT
      // ----------------------------------------------

      if (type === "STOCK_OUT") {
        return {
          ...emptyMovement(),
          issued: quantity,
        };
      }

      // ----------------------------------------------
      // RETURN
      // ----------------------------------------------

      if (type === "RETURN") {
        return {
          ...emptyMovement(),
          received: quantity,
        };
      }

      // ----------------------------------------------
      // WAREHOUSE TRANSFER
      // ----------------------------------------------

      if (type === "WAREHOUSE_TRANSFER") {
        if (movementWarehouseId === sourceId) {
          return {
            ...emptyMovement(),
            transferOut: quantity,
          };
        }

        if (movementWarehouseId === destinationId) {
          return {
            ...emptyMovement(),
            transferIn: quantity,
          };
        }

        return emptyMovement();
      }

      // ----------------------------------------------
      // REVERSALS
      // ----------------------------------------------

      if (type === "REVERSAL") {
        // Reversal of Stock In:
        // Remove the quantity previously received.

        if (originalType === "STOCK_IN") {
          return {
            ...emptyMovement(),
            reversalOut: quantity,
          };
        }

        // Reversal of Stock Out:
        // Restore the quantity previously issued.

        if (originalType === "STOCK_OUT") {
          return {
            ...emptyMovement(),
            reversalIn: quantity,
          };
        }

        // Reversal of Warehouse Transfer:
        // Restore source and remove destination stock.

        if (originalType === "WAREHOUSE_TRANSFER") {
          if (
            movementWarehouseId === originalSourceId
          ) {
            return {
              ...emptyMovement(),
              reversalIn: quantity,
            };
          }

          if (
            movementWarehouseId === originalDestinationId
          ) {
            return {
              ...emptyMovement(),
              reversalOut: quantity,
            };
          }
        }

        return emptyMovement();
      }

      // ----------------------------------------------
      // ADJUSTMENT
      // ----------------------------------------------

      // ----------------------------------------------
      // ADJUSTMENT
      // ----------------------------------------------

      // ----------------------------------------------
      // ADJUSTMENT
      // ----------------------------------------------

      if (type === "ADJUSTMENT") {
        const remarks = String(item.remarks || "")
          .trim()
          .toUpperCase();

        if (/\bINCREASE\b/.test(remarks)) {
          return {
            ...emptyMovement(),
            adjustmentIn: quantity,
          };
        }

        if (/\bDECREASE\b/.test(remarks)) {
          return {
            ...emptyMovement(),
            adjustmentOut: quantity,
          };
        }
      }

      return emptyMovement();
    }

    // --------------------------------------------------
    // PRODUCT FILTER OPTIONS
    // --------------------------------------------------

    const productOptionsMap = new Map();

    for (const item of transactionItems) {
      const product = item.product;

      if (!product) continue;

      const currentCategoryId = getId(product.category);

      if (
        categoryId &&
        currentCategoryId !== categoryId
      ) {
        continue;
      }

      const id = getId(product._id);

      if (!productOptionsMap.has(id)) {
        productOptionsMap.set(id, {
          _id: id,
          name: product.name || "",
          sku: product.sku || "",
          unit: product.unit || "PCS",
          categoryId: currentCategoryId,
          categoryName: product.category?.name || "",
          brandName: product.brand?.name || "",
        });
      }
    }

    // Include products that currently have inventory stock,
    // even if they have no matching transaction.

    for (const stock of actualInventoryBalances) {
      const product = stock.product;

      if (!product) continue;

      const currentCategoryId = getId(product.category);

      if (
        categoryId &&
        currentCategoryId !== categoryId
      ) {
        continue;
      }

      const id = getId(product._id);

      if (!productOptionsMap.has(id)) {
        productOptionsMap.set(id, {
          _id: id,
          name: product.name || "",
          sku: product.sku || "",
          unit: product.unit || "PCS",
          categoryId: currentCategoryId,
          categoryName: product.category?.name || "",
          brandName: product.brand?.name || "",
        });
      }
    }

    const products = Array.from(
      productOptionsMap.values()
    ).sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    // --------------------------------------------------
    // SEARCH
    // --------------------------------------------------

    function transactionMatchesSearch(transaction) {
  if (!search) return true;

  // Normalize search text.
  const normalize = (value) =>
    String(value ?? "")
      .toLowerCase()
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  // Collect searchable values from nested transaction objects.
  function collectSearchValues(value, results = [], visited = new Set()) {
    if (value === null || value === undefined) {
      return results;
    }

    if (value instanceof Date) {
      results.push(value.toISOString());
      results.push(value.toLocaleDateString("en-GB"));
      return results;
    }

    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      results.push(String(value));
      return results;
    }

    if (typeof value !== "object") {
      return results;
    }

    // Avoid circular references and internal database fields.
    if (visited.has(value)) return results;
    visited.add(value);

    if (Array.isArray(value)) {
      for (const item of value) {
        collectSearchValues(item, results, visited);
      }

      return results;
    }

    for (const [key, item] of Object.entries(value)) {
      if (
        key === "_id" ||
        key === "__v" ||
        key === "password" ||
        key === "passwordHash"
      ) {
        continue;
      }

      // Include the field name as well as its value.
      results.push(key.replace(/([A-Z])/g, " $1"));

      collectSearchValues(item, results, visited);
    }

    return results;
  }

  const searchableValues = collectSearchValues(transaction);

  const searchableText = normalize(searchableValues.join(" "));

  return searchableText.includes(normalize(search));
}

    // --------------------------------------------------
    // FILTER TRANSACTIONS
    // --------------------------------------------------

    let filteredTransactions = completeTransactions.filter(
      (transaction) => {
        const sourceId = getId(transaction.warehouse);

        const destinationId = getId(
          transaction.destinationWarehouse
        );

        if (
          warehouseId &&
          sourceId !== warehouseId &&
          destinationId !== warehouseId
        ) {
          return false;
        }

        if (
          transactionType &&
          transaction.transactionType !== transactionType
        ) {
          return false;
        }

        if (!matchesDate(transaction.transactionDate)) {
          return false;
        }

        if (
          categoryId &&
          !transaction.items.some(
            (item) =>
              getId(item.product?.category) === categoryId
          )
        ) {
          return false;
        }

        if (
          productId &&
          !transaction.items.some(
            (item) =>
              getId(item.product) === productId
          )
        ) {
          return false;
        }

        return transactionMatchesSearch(transaction);
      }
    );

    filteredTransactions = filteredTransactions.map(
      (transaction) => {
        let items = transaction.items;

        if (categoryId) {
          items = items.filter(
            (item) =>
              getId(item.product?.category) === categoryId
          );
        }

        if (productId) {
          items = items.filter(
            (item) =>
              getId(item.product) === productId
          );
        }

        return {
          ...transaction,

          items,

          itemCount: items.length,

          totalQuantity: items.reduce(
            (sum, item) =>
              sum + number(item.quantity),
            0
          ),
        };
      }
    );

    // --------------------------------------------------
    // BUILD WAREHOUSE LEDGER
    // --------------------------------------------------

    const balances = new Map();

    const completeLedger = [];

    function ensureBalance(product, warehouse) {
      const currentProductId = getId(product);

      const currentWarehouseId = getId(warehouse);

      const key =
        `${currentProductId}_${currentWarehouseId}`;

      if (!balances.has(key)) {
        balances.set(key, {
          productId: currentProductId,

          productName: product.name || "",
          sku: product.sku || "",
          unit: product.unit || "PCS",

          category: product.category?.name || "",
          categoryId: getId(product.category),

          brand: product.brand?.name || "",
          series: product.series?.name || "",

          warehouseId: currentWarehouseId,
          warehouse: warehouse.name || "",
          warehouseCode: warehouse.code || "",

          totalReceived: 0,
          totalIssued: 0,

          totalReversalIn: 0,
          totalReversalOut: 0,

          totalTransferIn: 0,
          totalTransferOut: 0,


          // Adjustment totals
          totalAdjustmentIn: 0,
          totalAdjustmentOut: 0,

          balance: 0,

          latestMovementDate: null,
          latestTransactionNumber: "",
        });
      }

      return balances.get(key);
    }
    function addLedgerRow(
      transaction,
      item,
      warehouse,
      movement
    ) {
      const product = item.product;

      if (!product || !warehouse) return;

      const balance = ensureBalance(
        product,
        warehouse
      );

      const quantity = number(item.quantity);

      const received = number(movement.received);
      const issued = number(movement.issued);

      const reversalIn = number(movement.reversalIn);
      const reversalOut = number(movement.reversalOut);

      const transferIn = number(movement.transferIn);
      const transferOut = number(movement.transferOut);

      const adjustmentIn = number(movement.adjustmentIn);
      const adjustmentOut = number(movement.adjustmentOut);

      balance.totalAdjustmentIn += adjustmentIn;
      balance.totalAdjustmentOut += adjustmentOut;

      balance.totalReceived += received;
      balance.totalIssued += issued;

      balance.totalReversalIn += reversalIn;
      balance.totalReversalOut += reversalOut;

      balance.totalTransferIn += transferIn;
      balance.totalTransferOut += transferOut;

      // Physical stock balance.

      balance.balance +=
        received -
        issued +
        reversalIn -
        reversalOut +
        transferIn -
        transferOut +
        adjustmentIn -
        adjustmentOut;

      balance.latestMovementDate =
        transaction.transactionDate;

      balance.latestTransactionNumber =
        transaction.transactionNumber || "";

      const details = getTransactionDetails(transaction);

      completeLedger.push({
        transactionId: transaction._id,

        transactionNumber:
          transaction.transactionNumber || "",

        transactionDate:
          transaction.transactionDate,

        transactionType:
          transaction.transactionType,

        status: transaction.status,

        reversalOf:
          transaction.reversalOf?._id || null,

        originalTransactionNumber:
          transaction.originalTransactionNumber || "",

        reversalReason:
          transaction.reversalReason || "",

        transferReference:
          transaction.transferReference || "",

        productId: getId(product),

        productName: product.name || "",
        sku: product.sku || "",
        unit: product.unit || "PCS",

        category: product.category?.name || "",
        categoryId: getId(product.category),

        brand: product.brand?.name || "",
        series: product.series?.name || "",

        warehouseId: getId(warehouse),
        warehouse: warehouse.name || "",
        warehouseCode: warehouse.code || "",

        quantity,

        received,
        issued,

        reversalIn,
        reversalOut,

        transferIn,
        transferOut,

        adjustmentIn,
        adjustmentOut,

        balance: balance.balance,

        ...details,

        itemRemarks: getText(item.remarks),
      });
    }

    // --------------------------------------------------
    // PROCESS ALL TRANSACTIONS
    // --------------------------------------------------

    for (const transaction of completeTransactions) {
      // Skip original transactions that have been reversed.
      // Their stock movement is represented by the REVERSAL transaction.

      if (transaction.status === "REVERSED") {
        continue;
      }

      const type = transaction.transactionType;

      // ----------------------------------------------
      // TRANSFER REVERSAL
      // ----------------------------------------------

      if (
        type === "REVERSAL" &&
        transaction.reversalOf?.transactionType ===
        "WAREHOUSE_TRANSFER"
      ) {
        const originalSource =
          transaction.reversalOf.warehouse;

        const originalDestination =
          transaction.reversalOf.destinationWarehouse;

        for (const item of transaction.items) {
          if (!item.product) continue;

          if (originalSource) {
            addLedgerRow(
              transaction,
              item,
              originalSource,
              getEffectiveMovement(
                transaction,
                item,
                getId(originalSource)
              )
            );
          }

          if (originalDestination) {
            addLedgerRow(
              transaction,
              item,
              originalDestination,
              getEffectiveMovement(
                transaction,
                item,
                getId(originalDestination)
              )
            );
          }
        }

        continue;
      }

      const sourceWarehouse = transaction.warehouse;

      const destinationWarehouse =
        transaction.destinationWarehouse;

      if (!sourceWarehouse) {
        continue;
      }

      for (const item of transaction.items) {
        if (!item.product) continue;

        // ----------------------------------------------
        // NORMAL WAREHOUSE TRANSFER
        // ----------------------------------------------

        if (type === "WAREHOUSE_TRANSFER") {
          addLedgerRow(
            transaction,
            item,
            sourceWarehouse,
            getEffectiveMovement(
              transaction,
              item,
              getId(sourceWarehouse)
            )
          );

          if (destinationWarehouse) {
            addLedgerRow(
              transaction,
              item,
              destinationWarehouse,
              getEffectiveMovement(
                transaction,
                item,
                getId(destinationWarehouse)
              )
            );
          }

          continue;
        }

        // ----------------------------------------------
        // OTHER TRANSACTIONS
        // ----------------------------------------------

        addLedgerRow(
          transaction,
          item,
          sourceWarehouse,
          getEffectiveMovement(
            transaction,
            item,
            getId(sourceWarehouse)
          )
        );
      }
    }

    // --------------------------------------------------
    // MERGE ACTUAL INVENTORY BALANCES
    // --------------------------------------------------

    // The transaction ledger above calculates movement from zero.
    // InventoryBalance stores the actual current stock, which may
    // include opening stock entered before transaction history began.
    // Derive that opening stock and apply it to every historical row
    // for the same product and warehouse.

    const openingBalances = new Map();

    for (const stock of actualInventoryBalances) {
      const product = stock.product;
      const warehouse = stock.warehouse;

      if (!product || !warehouse) continue;

      // Create the product/warehouse balance entry
      // if it does not already exist.

      const balance = ensureBalance(product, warehouse);

      const key =
        `${getId(product)}_${getId(warehouse)}`;

      // At this point balance.balance is the net movement
      // calculated from the transaction history, starting at zero.
      // Current physical stock minus net movement gives opening stock.

      const currentPhysicalStock = number(stock.quantity);
      const openingBalance =
        currentPhysicalStock - number(balance.balance);

      openingBalances.set(key, openingBalance);

      // Use InventoryBalance as the source of truth
      // for actual current physical stock.

      balance.balance = currentPhysicalStock;

      // Preserve reserved stock separately.

      balance.reservedQuantity = number(
        stock.reservedQuantity
      );

      balance.availableQuantity = Math.max(
        0,
        balance.balance - balance.reservedQuantity
      );
    }

    // Apply opening stock to historical running balances.
    // This keeps each transaction row's balance chronological
    // while the final balance remains sourced from InventoryBalance.

    for (const row of completeLedger) {
      const key = `${row.productId}_${row.warehouseId}`;
      const openingBalance = openingBalances.get(key) || 0;

      row.balance = number(row.balance) + openingBalance;
    }

    // --------------------------------------------------
    // LATEST LEDGER BALANCE
    // --------------------------------------------------

    const ledgerWithLatestBalance = completeLedger.map(
      (row) => {
        const key =
          `${row.productId}_${row.warehouseId}`;

        const currentBalance = balances.get(key);

        return {
          ...row,

          latestBalance:
            currentBalance?.balance || 0,

          currentStock:
            currentBalance?.balance || 0,
        };
      }
    );

    // --------------------------------------------------
    // FILTER LEDGER
    // --------------------------------------------------

    const displayLedger = ledgerWithLatestBalance.filter(
      (row) => {
        if (
          warehouseId &&
          row.warehouseId !== warehouseId
        ) {
          return false;
        }

        if (
          categoryId &&
          row.categoryId !== categoryId
        ) {
          return false;
        }

        if (
          productId &&
          row.productId !== productId
        ) {
          return false;
        }

        if (
          transactionType &&
          row.transactionType !== transactionType
        ) {
          return false;
        }

        if (!matchesDate(row.transactionDate)) {
          return false;
        }

        if (search) {
          const values = [
            row.transactionNumber,
            row.productName,
            row.sku,
            row.warehouse,
            row.transactionType,
            row.originalTransactionNumber,
            row.reversalReason,
            row.clientName,
            row.projectName,
            row.siteName,
            row.siteAddress,
            row.vendorName,
            row.itemRemarks,
          ];

          if (
            !values.some((value) =>
              String(value || "")
                .toLowerCase()
                .includes(search)
            )
          ) {
            return false;
          }
        }

        return true;
      }
    );

    // --------------------------------------------------
    // WAREHOUSE SUMMARY
    // --------------------------------------------------

    const warehouseSummary = Array.from(
      balances.values()
    )
      .filter((balance) => {
        if (
          warehouseId &&
          balance.warehouseId !== warehouseId
        ) {
          return false;
        }

        if (
          categoryId &&
          balance.categoryId !== categoryId
        ) {
          return false;
        }

        if (
          productId &&
          balance.productId !== productId
        ) {
          return false;
        }

        return true;
      })
      .sort((a, b) =>
        a.productName.localeCompare(b.productName)
      );

    // --------------------------------------------------
    // PRODUCT SUMMARY
    // --------------------------------------------------

    const productSummaryMap = new Map();

    for (const balance of warehouseSummary) {
      const id = balance.productId;

      if (!productSummaryMap.has(id)) {
        productSummaryMap.set(id, {
          productId: id,

          productName: balance.productName,
          sku: balance.sku,
          unit: balance.unit,

          category: balance.category,
          categoryId: balance.categoryId,

          brand: balance.brand,
          series: balance.series,

          totalReceived: 0,
          totalIssued: 0,

          totalReversalIn: 0,
          totalReversalOut: 0,

          totalTransferIn: 0,
          totalTransferOut: 0,

          totalAdjustmentIn: 0,
          totalAdjustmentOut: 0,
          currentBalance: 0,
          warehouseCount: 0,
        });
      }

      const summary = productSummaryMap.get(id);

      summary.totalReceived += balance.totalReceived;
      summary.totalIssued += balance.totalIssued;

      summary.totalReversalIn += balance.totalReversalIn;
      summary.totalReversalOut += balance.totalReversalOut;

      summary.totalTransferIn += balance.totalTransferIn;
      summary.totalTransferOut += balance.totalTransferOut;
      summary.totalAdjustmentIn += balance.totalAdjustmentIn;
      summary.totalAdjustmentOut += balance.totalAdjustmentOut;

      summary.currentBalance += balance.balance;
      summary.warehouseCount += 1;
    }

    const productSummary = Array.from(
      productSummaryMap.values()
    ).map((item) => ({
      ...item,

      // Frontend compatibility
      currentStock: item.currentBalance,

      // Original reversed Stock Out transactions are already skipped.
      // Do not subtract Stock Out reversals a second time.
      netStockIssued: item.totalIssued,
    }));

    // --------------------------------------------------
    // CATEGORY SUMMARY
    // --------------------------------------------------

    const categorySummaryMap = new Map();

    for (const item of productSummary) {
      const id = item.categoryId || "uncategorized";

      if (!categorySummaryMap.has(id)) {
        categorySummaryMap.set(id, {
          categoryId: id,
          category: item.category || "Uncategorized",

          totalReceived: 0,
          totalIssued: 0,

          totalReversalIn: 0,
          totalReversalOut: 0,

          totalAdjustmentIn: 0,
          totalAdjustmentOut: 0,

          totalTransferIn: 0,
          totalTransferOut: 0,

          currentBalance: 0,
          productCount: 0,
        });
      }

      const summary = categorySummaryMap.get(id);

      summary.totalReceived += item.totalReceived;
      summary.totalIssued += item.totalIssued;

      summary.totalReversalIn += item.totalReversalIn;
      summary.totalReversalOut += item.totalReversalOut;

      summary.totalTransferIn += item.totalTransferIn;
      summary.totalTransferOut += item.totalTransferOut;
      summary.totalAdjustmentIn += item.totalAdjustmentIn;
      summary.totalAdjustmentOut += item.totalAdjustmentOut;

      summary.currentBalance += item.currentBalance;
      summary.productCount += 1;
    }

    const categorySummary = Array.from(
      categorySummaryMap.values()
    ).map((item) => ({
      ...item,

      // Frontend compatibility
      currentStock: item.currentBalance,

      // Original reversed Stock Out transactions are already skipped.
      // Do not subtract Stock Out reversals a second time.
      netStockIssued: item.totalIssued,
    }));

    // --------------------------------------------------
    // OVERALL SUMMARY
    // --------------------------------------------------

    const grossStockOut = warehouseSummary.reduce(
      (sum, item) => sum + item.totalIssued,
      0
    );

    const totalReversalIn = warehouseSummary.reduce(
      (sum, item) => sum + item.totalReversalIn,
      0
    );

    const summary = {
      totalStockIn: warehouseSummary.reduce(
        (sum, item) => sum + item.totalReceived,
        0
      ),

      // Original reversed Stock Out transactions are already skipped.
      // Therefore, totalIssued is already the net issued quantity.
      totalStockOut: grossStockOut,

      // Issued quantity from active Stock Out transactions.
      grossStockOut,

      totalReversalIn,

      totalReversalOut: warehouseSummary.reduce(
        (sum, item) => sum + item.totalReversalOut,
        0
      ),

      totalTransferIn: warehouseSummary.reduce(
        (sum, item) => sum + item.totalTransferIn,
        0
      ),

      totalTransferOut: warehouseSummary.reduce(
        (sum, item) => sum + item.totalTransferOut,
        0
      ),

      totalAdjustmentIn: warehouseSummary.reduce(
        (sum, item) => sum + item.totalAdjustmentIn,
        0
      ),

      totalAdjustmentOut: warehouseSummary.reduce(
        (sum, item) => sum + item.totalAdjustmentOut,
        0
      ),

      currentStock: warehouseSummary.reduce(
        (sum, item) => sum + item.balance,
        0
      ),

      totalProducts: await Product.countDocuments({
        status: "ACTIVE",

        ...(categoryId
          ? { category: categoryId }
          : {}),

        ...(productId
          ? { _id: productId }
          : {}),
      }),

      totalMovements: displayLedger.length,
    };

    summary.netStockIssued = summary.totalStockOut;

    // --------------------------------------------------
    // RECENT STOCK RECEIVED
    // --------------------------------------------------

    const recentReceived = completeTransactions
      .filter((transaction) =>
        ["STOCK_IN", "RETURN", "WAREHOUSE_TRANSFER"].includes(
          transaction.transactionType
        )
      )
      .flatMap((transaction) => {
        const isTransfer =
          transaction.transactionType === "WAREHOUSE_TRANSFER";

        const warehouse = isTransfer
          ? transaction.destinationWarehouse
          : transaction.warehouse;

        const movementWarehouseId = getId(warehouse);

        // Apply warehouse filter to the receiving warehouse.

        if (
          warehouseId &&
          movementWarehouseId !== warehouseId
        ) {
          return [];
        }

        const details = getTransactionDetails(transaction);

        return transaction.items
          .filter((item) => {
            if (!item.product) return false;

            if (
              categoryId &&
              getId(item.product.category) !== categoryId
            ) {
              return false;
            }

            if (
              productId &&
              getId(item.product) !== productId
            ) {
              return false;
            }

            return true;
          })
          .map((item) => {
            const movement = getEffectiveMovement(
              transaction,
              item,
              movementWarehouseId
            );

            return {
              ...details,

              transactionId: getId(transaction._id),
              transactionNumber: transaction.transactionNumber,
              transactionType: transaction.transactionType,
              transactionDate: transaction.transactionDate,

              productId: getId(item.product),
              productName: item.product.name || "",
              sku: item.product.sku || "",
              category: item.product.category?.name || "",
              unit: item.product.unit || "PCS",

              warehouse,

              received: movement.received || 0,
              transferIn: movement.transferIn || 0,

              itemRemarks: item.remarks || "",
            };
          })
          .filter(
            (row) =>
              Number(row.received || 0) > 0 ||
              Number(row.transferIn || 0) > 0
          );
      })
      .slice(-10)
      .reverse();

    // --------------------------------------------------
    // PRODUCT HISTORY
    // --------------------------------------------------

    let selectedProductSummary = null;
    let selectedProductLedger = [];

    if (productId) {
      selectedProductSummary =
        productSummary.find(
          (item) => item.productId === productId
        ) || null;

      selectedProductLedger = displayLedger
        .filter((row) => row.productId === productId)
        .sort(
          (a, b) =>
            new Date(a.transactionDate) -
            new Date(b.transactionDate)
        );
    }

    // --------------------------------------------------
    // WAREHOUSE LEDGER
    // --------------------------------------------------

    const warehouseLedger = displayLedger
      .filter((row) => {
        if (!warehouseId) return true;

        return row.warehouseId === warehouseId;
      })
      .sort(
        (a, b) =>
          new Date(b.transactionDate) -
          new Date(a.transactionDate)
      );

    // --------------------------------------------------
    // TRANSACTION HISTORY
    // --------------------------------------------------

    const transactionHistory = filteredTransactions.sort(
      (a, b) =>
        new Date(b.transactionDate) -
        new Date(a.transactionDate)
    );

    // --------------------------------------------------
    // RESPONSE
    // --------------------------------------------------

    return NextResponse.json(
      {
        success: true,

        summary,

        categories,
        warehouses,
        products,

        transactions: transactionHistory,

        transactionHistory,

        ledger: displayLedger,

        warehouseLedger,

        warehouseSummary,

        productSummary,
        productStockSummary: productSummary,

        categorySummary,

        recentReceived,

        productHistory: {
          summary: selectedProductSummary,
          ledger: selectedProductLedger,
        },

        filters: {
          category: categoryId,
          product: productId,
          warehouse: warehouseId,
          type: transactionType,
          search,
          dateFrom,
          dateTo,
        },
      },
      {
        status: 200,
      }
    );
  } catch (error) {
    console.error("Stock History API Error:", error);

    return NextResponse.json(
      {
        success: false,

        message:
          error.message || "Failed to load stock history.",
      },
      {
        status: 500,
      }
    );
  }
}