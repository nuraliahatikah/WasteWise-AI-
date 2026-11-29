import { useState, useEffect } from "react";
import FoodScanner from "./FoodScanner";
import FoodInventory from "./FoodInventory";
import FoodRescue from "./FoodRescue";
import FoodAnalytics from "./FoodAnalytics";
import {
  Leaf,
  LayoutDashboard,
  ScanLine,
  Package,
  Recycle,
  BarChart3,
  TrendingDown,
  Utensils,
  Clock,
  ArrowUpRight,
  Bell,
  Search
} from "lucide-react";

import "./App.css";

const INVENTORY_KEY = "wastewise_inventory";
const RESCUE_KEY = "wastewise_rescue";

function App() {
  const [activePage, setActivePage] = useState("dashboard");

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Leaf size={24} /></div>
          <h2>WasteWise<span>AI</span></h2>
        </div>

        <p className="nav-label">MENU</p>

        <nav>
          <button
            className={`nav-item ${activePage === "dashboard" ? "active" : ""}`}
            onClick={() => setActivePage("dashboard")}
          >
            <LayoutDashboard size={19} /> Dashboard
          </button>

          <button
            className={`nav-item ${activePage === "analytics" ? "active" : ""}`}
            onClick={() => setActivePage("analytics")}
          >
            <BarChart3 size={19} /> Food Analytics
          </button>

          <button
            className={`nav-item ${activePage === "scanner" ? "active" : ""}`}
            onClick={() => setActivePage("scanner")}
          >
            <ScanLine size={19} /> AI Food Scanner
          </button>

          <button
            className={`nav-item ${activePage === "inventory" ? "active" : ""}`}
            onClick={() => setActivePage("inventory")}
          >
            <Package size={19} /> Food Inventory
          </button>

          <button
            className={`nav-item ${activePage === "rescue" ? "active" : ""}`}
            onClick={() => setActivePage("rescue")}
          >
            <Recycle size={19} /> Food Rescue
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="eco-card">
            <Leaf size={22} />
            <h4>Make Every Meal Count!</h4>
            <p>Small actions today create a sustainable tomorrow.</p>
          </div>
          <p className="version">WasteWise AI · Version 1.0</p>
        </div>
      </aside>

      <main className="main-content">
        {activePage === "dashboard" && <Dashboard onNavigate={setActivePage} />}

        {activePage === "analytics" && <FoodAnalytics />}

        {activePage === "scanner" && <FoodScanner />}

        {activePage === "inventory" && <FoodInventory />}

        {activePage === "rescue" && <FoodRescue />}
      </main>
    </div>
  );
}

function getStatus(date) {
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

function Dashboard({ onNavigate }) {
  const [inventory, setInventory] = useState([]);
  const [rescueListings, setRescueListings] = useState([]);

  useEffect(() => {
    const loadData = () => {
      try {
        const inv = localStorage.getItem(INVENTORY_KEY);
        setInventory(inv ? JSON.parse(inv) : []);
      } catch {
        setInventory([]);
      }

      try {
        const rescue = localStorage.getItem(RESCUE_KEY);
        setRescueListings(rescue ? JSON.parse(rescue) : []);
      } catch {
        setRescueListings([]);
      }
    };

    loadData();

    const handleStorage = (e) => {
      if (!e || e.key === INVENTORY_KEY || e.key === RESCUE_KEY || e.key === null) {
        loadData();
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const rescuedItems = rescueListings.filter((i) => i.status === "Rescued");
  const rescuedCount = rescuedItems.length;

  const expiringSoonCount = inventory.filter(
    (item) => getStatus(item.expiry) === "Expiring Soon"
  ).length;

  // Approximate rescued weight in kg for real summary
  const rescuedKg = rescuedItems.reduce((acc, item) => {
    const qty = Number(item.quantity) || 1;
    const unit = (item.unit || "pcs").toLowerCase();
    if (unit === "kg") return acc + qty;
    if (unit === "grams" || unit === "g") return acc + qty / 1000;
    if (unit === "litres" || unit === "l") return acc + qty;
    return acc + qty * 0.3;
  }, 0);

  const roundedKg = Math.round(rescuedKg * 10) / 10;
  const recentItems = inventory.slice(-3).reverse();

  return (
    <>
      <header className="topbar">
        <div>
          <p className="welcome">WELCOME BACK 👋</p>
          <h1>Dashboard</h1>
        </div>
        <div className="top-actions">
          <button className="icon-button" aria-label="Search">
            <Search size={19} />
          </button>
          <button className="icon-button" aria-label="Notifications">
            <Bell size={19} />
          </button>
          <div className="profile">
            <div className="avatar">U</div>
            <div><strong>User</strong><small>Food Saver</small></div>
          </div>
        </div>
      </header>

      <section className="hero">
        <div>
          <span className="hero-tag">🌱 SMART FOOD MANAGEMENT</span>
          <h2>Save Food, Save the Planet.</h2>
          <p>Track your food, reduce waste, and make smarter decisions with live analytics and rescue workflows.</p>
          <div className="hero-actions-row">
            <button
              className="hero-nav-btn"
              onClick={() => onNavigate("analytics")}
            >
              <BarChart3 size={17} /> View Analytics
            </button>
            <button
              className="hero-nav-btn secondary"
              onClick={() => onNavigate("inventory")}
            >
              <Package size={17} /> Manage Inventory
            </button>
          </div>
        </div>
        <div className="hero-decoration"><Leaf size={110} strokeWidth={1.2} /></div>
      </section>

      <section className="stats-grid">
        <StatCard
          icon={<Utensils />}
          label="Total Inventory"
          value={inventory.length}
          note="Active tracked food"
          onClick={() => onNavigate("inventory")}
        />
        <StatCard
          icon={<TrendingDown />}
          label="Waste Reduced (Est.)"
          value={`${roundedKg} kg`}
          note="Based on rescued food"
          onClick={() => onNavigate("analytics")}
        />
        <StatCard
          icon={<Recycle />}
          label="Food Rescued"
          value={rescuedCount}
          note="Completed rescue actions"
          onClick={() => onNavigate("rescue")}
        />
        <StatCard
          icon={<Clock />}
          label="Expiring Soon"
          value={expiringSoonCount}
          note="Needs your attention"
          onClick={() => onNavigate("inventory")}
        />
      </section>

      <section className="content-grid">
        <div className="panel inventory-panel">
          <div className="panel-heading">
            <div>
              <h3>Recent Food Inventory</h3>
              <p>Items currently tracked in your inventory.</p>
            </div>
            <button
              className="panel-link-btn"
              onClick={() => onNavigate("inventory")}
            >
              View All <ArrowUpRight size={16} />
            </button>
          </div>

          <div className="food-list">
            {recentItems.length === 0 ? (
              <p className="empty-panel-text">No items in your inventory yet.</p>
            ) : (
              recentItems.map((item) => {
                const status = getStatus(item.expiry);
                return (
                  <FoodItem
                    key={item.id}
                    name={item.name}
                    category={item.category}
                    expiry={`Expires ${item.expiry}`}
                    status={status}
                  />
                );
              })
            )}
          </div>
        </div>

        <div className="panel impact-panel">
          <div className="panel-heading">
            <div><h3>Your Impact</h3><p>Real-time tracked impact.</p></div>
            <button
              className="panel-link-btn"
              onClick={() => onNavigate("analytics")}
              aria-label="View detailed analytics"
            >
              <ArrowUpRight size={20} />
            </button>
          </div>
          <div className="impact-icon"><Leaf size={30} /></div>
          <h2>{roundedKg} kg</h2>
          <p className="impact-description">Estimated food waste prevented</p>
          <div className="impact-progress">
            <div
              style={{
                width: `${Math.min(Math.round((roundedKg / 20) * 100), 100)}%`
              }}
            />
          </div>
          <small>
            {roundedKg > 0
              ? `${Math.round((roundedKg / 20) * 100)}% of 20 kg milestone`
              : "Rescue food to start building your impact"}
          </small>
        </div>
      </section>
    </>
  );
}

function StatCard({ icon, label, value, note, onClick }) {
  return (
    <div
      className={`stat-card ${onClick ? "clickable" : ""}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <div className="stat-icon">{icon}</div>
      <p>{label}</p>
      <h2>{value}</h2>
      <small>{note}</small>
    </div>
  );
}

function FoodItem({ name, category, expiry, status }) {
  return (
    <div className="food-item">
      <div className="food-symbol"><Leaf size={20} /></div>
      <div className="food-details">
        <strong>{name}</strong>
        <small>{category} · {expiry}</small>
      </div>
      <span
        className={`status ${
          status === "Fresh"
            ? "fresh"
            : status === "Expired"
            ? "expired"
            : "expiring"
        }`}
      >
        {status}
      </span>
    </div>
  );
}

export default App;
