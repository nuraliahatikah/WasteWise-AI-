import { useState, useEffect, useMemo, useCallback } from "react";
import {
  BarChart3,
  Package,
  CheckCircle,
  Clock,
  AlertTriangle,
  Recycle,
  Leaf,
  Droplets,
  Info,
  Layers
} from "lucide-react";

const INVENTORY_KEY = "wastewise_inventory";
const RESCUE_KEY = "wastewise_rescue";

function getFoodStatus(date) {
  if (!date) return "Unknown";
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiryDate = new Date(`${date}T00:00:00`);
  if (isNaN(expiryDate.getTime())) return "Unknown";

  const diffTime = expiryDate.getTime() - today.getTime();
  const days = Math.round(diffTime / (1000 * 60 * 60 * 24));

  if (days < 0) return "Expired";
  if (days <= 2) return "Expiring Soon";
  return "Fresh";
}

// Estimates approximate weight in kg for an item based on its category and unit
function estimateItemWeightKg(item) {
  const qty = Number(item.quantity) || 1;
  const unit = (item.unit || "pcs").toLowerCase();

  if (unit === "kg") return qty;
  if (unit === "grams" || unit === "g") return qty / 1000;
  if (unit === "litres" || unit === "l") return qty * 1.0; // ~1 kg per liter

  // unit == 'pcs' or 'packs' or default
  // Typical average weights per piece/pack by category
  const categoryWeights = {
    Vegetables: 0.25,
    Fruits: 0.2,
    Dairy: 0.5,
    Meat: 0.5,
    Seafood: 0.4,
    Bakery: 0.4,
    Other: 0.3
  };

  const perUnit = categoryWeights[item.category] || 0.3;
  return qty * perUnit;
}

function getStoredInventory() {
  try {
    const savedInv = localStorage.getItem(INVENTORY_KEY);
    return savedInv ? JSON.parse(savedInv) : [];
  } catch {
    return [];
  }
}

function getStoredRescueListings() {
  try {
    const savedRescue = localStorage.getItem(RESCUE_KEY);
    return savedRescue ? JSON.parse(savedRescue) : [];
  } catch {
    return [];
  }
}

export default function FoodAnalytics() {
  const [inventory, setInventory] = useState(getStoredInventory);
  const [rescueListings, setRescueListings] = useState(getStoredRescueListings);

  const reloadData = useCallback(() => {
    setInventory(getStoredInventory());
    setRescueListings(getStoredRescueListings());
  }, []);

  useEffect(() => {
    // Listen for storage events across tabs or local updates
    const handleStorageChange = (e) => {
      if (!e || e.key === INVENTORY_KEY || e.key === RESCUE_KEY || e.key === null) {
        reloadData();
      }
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("wastewise_data_updated", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("wastewise_data_updated", handleStorageChange);
    };
  }, [reloadData]);

  // Compute stats
  const stats = useMemo(() => {
    const totalInventory = inventory.length;

    let fresh = 0;
    let expiringSoon = 0;
    let expired = 0;

    const categoryBreakdown = {};

    inventory.forEach((item) => {
      const status = getFoodStatus(item.expiry);
      if (status === "Fresh") fresh++;
      else if (status === "Expiring Soon") expiringSoon++;
      else if (status === "Expired") expired++;

      const cat = item.category || "Other";
      categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + 1;
    });

    // Rescue activity stats
    const totalListings = rescueListings.length;
    const rescuedItems = rescueListings.filter((i) => i.status === "Rescued");
    const rescuedCount = rescuedItems.length;
    const availableCount = rescueListings.filter((i) => i.status === "Available").length;

    // Benchmark estimates:
    // 1 kg food waste ~ 2.5 kg CO2e greenhouse gas emissions
    // 1 kg food waste ~ 850 litres of embedded water footprint
    // 1 kg food waste ~ RM 15.00 average grocery value
    let rescuedKg = 0;
    rescuedItems.forEach((item) => {
      rescuedKg += estimateItemWeightKg(item);
    });

    let inventoryKg = 0;
    inventory.forEach((item) => {
      inventoryKg += estimateItemWeightKg(item);
    });

    const estCo2SavedKg = Math.round(rescuedKg * 2.5 * 10) / 10;
    const estWaterSavedL = Math.round(rescuedKg * 850);
    const estMoneySaved = Math.round(rescuedKg * 15 * 10) / 10;

    return {
      totalInventory,
      fresh,
      expiringSoon,
      expired,
      totalListings,
      rescuedCount,
      availableCount,
      categoryBreakdown,
      rescuedKg: Math.round(rescuedKg * 10) / 10,
      inventoryKg: Math.round(inventoryKg * 10) / 10,
      estCo2SavedKg,
      estWaterSavedL,
      estMoneySaved
    };
  }, [inventory, rescueListings]);

  // Donut chart calculations for Food Status
  const statusSegments = useMemo(() => {
    const total = stats.totalInventory;
    if (total === 0) return [];

    const data = [
      { label: "Fresh", count: stats.fresh, color: "#28a745" },
      { label: "Expiring Soon", count: stats.expiringSoon, color: "#f59e0b" },
      { label: "Expired", count: stats.expired, color: "#dc3545" }
    ];

    let currentAngle = 0;
    return data.map((d) => {
      const percentage = (d.count / total) * 100;
      const angle = (d.count / total) * 360;
      const startAngle = currentAngle;
      const endAngle = currentAngle + angle;
      currentAngle = endAngle;

      // SVG Donut slice coordinates (Center 100,100, radius 80, inner radius 50)
      const rOuter = 80;
      const rInner = 50;
      const cx = 100;
      const cy = 100;

      const toRad = (deg) => ((deg - 90) * Math.PI) / 180;

      const x1 = cx + rOuter * Math.cos(toRad(startAngle));
      const y1 = cy + rOuter * Math.sin(toRad(startAngle));
      const x2 = cx + rOuter * Math.cos(toRad(endAngle - 0.01));
      const y2 = cy + rOuter * Math.sin(toRad(endAngle - 0.01));

      const ix1 = cx + rInner * Math.cos(toRad(endAngle - 0.01));
      const iy1 = cy + rInner * Math.sin(toRad(endAngle - 0.01));
      const ix2 = cx + rInner * Math.cos(toRad(startAngle));
      const iy2 = cy + rInner * Math.sin(toRad(startAngle));

      const largeArc = angle > 180 ? 1 : 0;

      const pathData =
        d.count === total
          ? `M ${cx} ${cy - rOuter} A ${rOuter} ${rOuter} 0 1 1 ${cx - 0.01} ${cy - rOuter} A ${rInner} ${rInner} 0 1 0 ${cx} ${cy - rInner} Z`
          : `M ${x1} ${y1} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${rInner} ${rInner} 0 ${largeArc} 0 ${ix2} ${iy2} Z`;

      return {
        ...d,
        percentage: Math.round(percentage),
        path: pathData
      };
    });
  }, [stats]);

  // Rescue bar chart data
  const rescueActivityData = useMemo(() => {
    const maxVal = Math.max(stats.totalListings, stats.availableCount, stats.rescuedCount, 1);
    return [
      {
        label: "Total Created",
        count: stats.totalListings,
        color: "#16a34a",
        heightPct: (stats.totalListings / maxVal) * 100
      },
      {
        label: "Active Listings",
        count: stats.availableCount,
        color: "#f59e0b",
        heightPct: (stats.availableCount / maxVal) * 100
      },
      {
        label: "Completed Rescues",
        count: stats.rescuedCount,
        color: "#2563eb",
        heightPct: (stats.rescuedCount / maxVal) * 100
      }
    ];
  }, [stats]);

  return (
    <div className="analytics-page">
      <header className="analytics-header">
        <div>
          <p className="welcome">SUSTAINABILITY INTELLIGENCE</p>
          <h1>Food Waste Analytics</h1>
          <p className="analytics-subtitle">
            Real-time statistics computed directly from your inventory and food rescue actions.
          </p>
        </div>
        <div className="analytics-badge">
          <BarChart3 size={17} /> Live Data
        </div>
      </header>

      {/* Primary KPI Stats Grid */}
      <section className="analytics-kpi-grid">
        <div className="kpi-card total">
          <div className="kpi-icon-wrap" style={{ background: "#e8f5e9", color: "#2e7d32" }}>
            <Package size={22} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Total Inventory</span>
            <h2 className="kpi-value">{stats.totalInventory}</h2>
            <small className="kpi-note">{stats.inventoryKg} kg tracked</small>
          </div>
        </div>

        <div className="kpi-card fresh">
          <div className="kpi-icon-wrap" style={{ background: "#eaf6ed", color: "#28a745" }}>
            <CheckCircle size={22} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Fresh Food</span>
            <h2 className="kpi-value">{stats.fresh}</h2>
            <small className="kpi-note">
              {stats.totalInventory > 0
                ? `${Math.round((stats.fresh / stats.totalInventory) * 100)}% of inventory`
                : "Safe for consumption"}
            </small>
          </div>
        </div>

        <div className="kpi-card expiring">
          <div className="kpi-icon-wrap" style={{ background: "#fff8e1", color: "#d97706" }}>
            <Clock size={22} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Expiring Soon</span>
            <h2 className="kpi-value">{stats.expiringSoon}</h2>
            <small className="kpi-note">Within next 2-3 days</small>
          </div>
        </div>

        <div className="kpi-card expired">
          <div className="kpi-icon-wrap" style={{ background: "#fdedec", color: "#dc3545" }}>
            <AlertTriangle size={22} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Expired Items</span>
            <h2 className="kpi-value">{stats.expired}</h2>
            <small className="kpi-note">Needs disposal/compost</small>
          </div>
        </div>

        <div className="kpi-card rescued">
          <div className="kpi-icon-wrap" style={{ background: "#eff6ff", color: "#2563eb" }}>
            <Recycle size={22} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Food Rescued</span>
            <h2 className="kpi-value">{stats.rescuedCount}</h2>
            <small className="kpi-note">{stats.rescuedKg} kg diverted from waste</small>
          </div>
        </div>
      </section>

      {/* Visual Charts Grid */}
      <section className="analytics-charts-grid">
        {/* Status Distribution Chart */}
        <div className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h3>Food Status Distribution</h3>
              <p>Breakdown of current inventory shelf life</p>
            </div>
            <Layers size={18} color="#29954d" />
          </div>

          {stats.totalInventory === 0 ? (
            <div className="chart-empty-state">
              <Package size={36} />
              <h4>No inventory recorded</h4>
              <p>Add items in Food Inventory to view live status distribution.</p>
            </div>
          ) : (
            <div className="donut-chart-container">
              <div className="donut-svg-wrapper">
                <svg viewBox="0 0 200 200" className="donut-svg">
                  {statusSegments.map((segment) =>
                    segment.count > 0 ? (
                      <path
                        key={segment.label}
                        d={segment.path}
                        fill={segment.color}
                        className="donut-slice"
                      >
                        <title>
                          {segment.label}: {segment.count} ({segment.percentage}%)
                        </title>
                      </path>
                    ) : null
                  )}
                  <text x="100" y="96" textAnchor="middle" className="donut-center-num">
                    {stats.totalInventory}
                  </text>
                  <text x="100" y="114" textAnchor="middle" className="donut-center-label">
                    Items
                  </text>
                </svg>
              </div>

              <div className="chart-legend">
                <div className="legend-item">
                  <div className="legend-color-box" style={{ background: "#28a745" }} />
                  <div className="legend-text">
                    <strong>Fresh</strong>
                    <span>
                      {stats.fresh} items ({Math.round((stats.fresh / stats.totalInventory) * 100)}%)
                    </span>
                  </div>
                </div>

                <div className="legend-item">
                  <div className="legend-color-box" style={{ background: "#f59e0b" }} />
                  <div className="legend-text">
                    <strong>Expiring Soon</strong>
                    <span>
                      {stats.expiringSoon} items (
                      {Math.round((stats.expiringSoon / stats.totalInventory) * 100)}%)
                    </span>
                  </div>
                </div>

                <div className="legend-item">
                  <div className="legend-color-box" style={{ background: "#dc3545" }} />
                  <div className="legend-text">
                    <strong>Expired</strong>
                    <span>
                      {stats.expired} items (
                      {Math.round((stats.expired / stats.totalInventory) * 100)}%)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Rescue Activity Chart */}
        <div className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h3>Food Rescue Activity</h3>
              <p>Status of listings and successful rescues</p>
            </div>
            <Recycle size={18} color="#29954d" />
          </div>

          {stats.totalListings === 0 ? (
            <div className="chart-empty-state">
              <Recycle size={36} />
              <h4>No rescue actions yet</h4>
              <p>Create listings in Food Rescue to track rescue performance.</p>
            </div>
          ) : (
            <div className="bar-chart-container">
              <div className="bar-chart-bars">
                {rescueActivityData.map((bar) => (
                  <div className="bar-col" key={bar.label}>
                    <div className="bar-val">{bar.count}</div>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          height: `${Math.max(bar.heightPct, 6)}%`,
                          backgroundColor: bar.color
                        }}
                      />
                    </div>
                    <div className="bar-label">{bar.label}</div>
                  </div>
                ))}
              </div>

              <div className="rescue-rate-box">
                <div className="rate-info">
                  <span>Rescue Success Rate</span>
                  <strong>
                    {stats.totalListings > 0
                      ? `${Math.round((stats.rescuedCount / stats.totalListings) * 100)}%`
                      : "0%"}
                  </strong>
                </div>
                <div className="rate-bar-track">
                  <div
                    className="rate-bar-fill"
                    style={{
                      width: `${
                        stats.totalListings > 0
                          ? Math.round((stats.rescuedCount / stats.totalListings) * 100)
                          : 0
                      }%`
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Environmental Impact Section */}
      <section className="panel impact-section-panel">
        <div className="panel-heading">
          <div>
            <h3>Environmental & Economic Impact</h3>
            <p>Calculated estimates based on food rescued through WasteWise AI</p>
          </div>
          <Leaf size={22} color="#2e7d32" />
        </div>

        <div className="impact-cards-grid">
          <div className="impact-metric-card co2">
            <div className="impact-metric-header">
              <span className="impact-metric-tag">ESTIMATED EMISSIONS SAVED</span>
              <Leaf size={20} />
            </div>
            <h2>{stats.estCo2SavedKg} kg</h2>
            <p className="impact-metric-unit">CO₂ Equivalent Prevented</p>
            <div className="impact-benchmark">
              <span>Benchmark: ~2.5 kg CO₂e saved per 1 kg food waste prevented</span>
            </div>
          </div>

          <div className="impact-metric-card water">
            <div className="impact-metric-header">
              <span className="impact-metric-tag">ESTIMATED WATER CONSERVED</span>
              <Droplets size={20} />
            </div>
            <h2>{stats.estWaterSavedL.toLocaleString()} L</h2>
            <p className="impact-metric-unit">Agricultural Water Preserved</p>
            <div className="impact-benchmark">
              <span>Benchmark: ~850 litres embedded water per 1 kg food saved</span>
            </div>
          </div>

          <div className="impact-metric-card money">
            <div className="impact-metric-header">
              <span className="impact-metric-tag">ESTIMATED VALUE PRESERVED</span>
              <span className="currency-badge">RM</span>
            </div>
            <h2>RM {stats.estMoneySaved.toFixed(2)}</h2>
            <p className="impact-metric-unit">Grocery Value Saved</p>
            <div className="impact-benchmark">
              <span>Benchmark: ~RM 15.00 average grocery value per 1 kg food saved</span>
            </div>
          </div>
        </div>

        {/* Clear Transparency & Methodology Disclaimer */}
        <div className="impact-methodology-note">
          <Info size={18} />
          <div>
            <strong>Labelled Calculation Note:</strong> Environmental and financial impact metrics
            are mathematical estimates derived from your actual {stats.rescuedCount} rescued food items
            (~{stats.rescuedKg} kg) using standard global lifecycle benchmarks (FAO / WRAP food loss factors).
            These figures represent modelled environmental savings and are not direct laboratory measurements.
          </div>
        </div>
      </section>
    </div>
  );
}
