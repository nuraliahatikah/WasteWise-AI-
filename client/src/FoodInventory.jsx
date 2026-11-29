import { useState, useMemo, useEffect } from "react";
import {
    Plus,
    Search,
    Trash2,
    Package,
    AlertTriangle,
    CheckCircle,
    Clock
} from "lucide-react";

const initialInventory = [];

function FoodInventory() {
    const [items, setItems] = useState(() => {
        try {
            const savedItems = localStorage.getItem("wastewise_inventory");

            return savedItems
                ? JSON.parse(savedItems)
                : initialInventory;
        } catch (error) {
            console.error("Unable to load inventory:", error);
            return initialInventory;
        }
    });
    useEffect(() => {
        localStorage.setItem(
            "wastewise_inventory",
            JSON.stringify(items)
        );
    }, [items]);


    const [name, setName] = useState("");
    const [category, setCategory] = useState("Vegetables");
    const [quantity, setQuantity] = useState("1");
    const [unit, setUnit] = useState("pcs");
    const [expiry, setExpiry] = useState("");
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("All");

    const getStatus = (date) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const expiryDate = new Date(date + "T00:00:00");
        const days = Math.round(
            (expiryDate - today) / (1000 * 60 * 60 * 24)
        );

        if (days < 0) return "Expired";
        if (days <= 2) return "Expiring Soon";
        return "Fresh";
    };

    const filteredItems = useMemo(() => {
        return items.filter((item) => {
            const matchesSearch = item.name
                .toLowerCase()
                .includes(search.toLowerCase());

            const status = getStatus(item.expiry);
            const matchesFilter =
                filter === "All" || status === filter;

            return matchesSearch && matchesFilter;
        });
    }, [items, search, filter]);

    const addItem = (e) => {
        e.preventDefault();

        if (!name.trim() || !expiry || Number(quantity) <= 0) {
            return;
        }

        setItems((previous) => [
            ...previous,
            {
                id: Date.now(),
                name: name.trim(),
                category,
                quantity: Number(quantity),
                unit,
                expiry
            }
        ]);

        setName("");
        setQuantity("1");
        setExpiry("");
    };

    const deleteItem = (id) => {
        setItems((previous) =>
            previous.filter((item) => item.id !== id)
        );
    };

    const freshCount = items.filter(
        (item) => getStatus(item.expiry) === "Fresh"
    ).length;

    const expiringCount = items.filter(
        (item) => getStatus(item.expiry) === "Expiring Soon"
    ).length;

    const expiredCount = items.filter(
        (item) => getStatus(item.expiry) === "Expired"
    ).length;

    return (
        <div className="inventory-page">
            <header className="inventory-header">
                <div>
                    <p className="welcome">SMART FOOD MANAGEMENT</p>
                    <h1>Food Inventory</h1>
                    <p>Manage your food and prevent unnecessary waste.</p>
                </div>
            </header>

            <div className="inventory-stats">
                <div className="inventory-stat">
                    <Package />
                    <span>Total Items</span>
                    <h2>{items.length}</h2>
                </div>

                <div className="inventory-stat">
                    <CheckCircle />
                    <span>Fresh</span>
                    <h2>{freshCount}</h2>
                </div>

                <div className="inventory-stat">
                    <Clock />
                    <span>Expiring Soon</span>
                    <h2>{expiringCount}</h2>
                </div>

                <div className="inventory-stat">
                    <AlertTriangle />
                    <span>Expired</span>
                    <h2>{expiredCount}</h2>
                </div>
            </div>

            <div className="panel inventory-form-panel">
                <h3><Plus size={19} /> Add Food Item</h3>

                <form onSubmit={addItem} className="inventory-form">
                    <input
                        placeholder="Food name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />

                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                    >
                        <option>Vegetables</option>
                        <option>Fruits</option>
                        <option>Dairy</option>
                        <option>Meat</option>
                        <option>Seafood</option>
                        <option>Bakery</option>
                        <option>Other</option>
                    </select>

                    <input
                        type="number"
                        min="1"
                        placeholder="Quantity"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        required
                    />

                    <select
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                    >
                        <option>pcs</option>
                        <option>kg</option>
                        <option>grams</option>
                        <option>litres</option>
                        <option>packs</option>
                    </select>

                    <input
                        type="date"
                        value={expiry}
                        min={new Date().toLocaleDateString("en-CA")}
                        onChange={(e) => setExpiry(e.target.value)}
                        required
                    />

                    <button type="submit" className="primary-button">
                        <Plus size={17} /> Add Item
                    </button>
                </form>
            </div>

            <div className="panel inventory-table-panel">
                <div className="inventory-toolbar">
                    <div>
                        <h3>My Food Items</h3>
                        <p>Monitor your food inventory.</p>
                    </div>

                    <div className="inventory-search">
                        <Search size={17} />
                        <input
                            placeholder="Search food..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="inventory-filters">
                    {["All", "Fresh", "Expiring Soon", "Expired"].map(
                        (status) => (
                            <button
                                key={status}
                                className={filter === status ? "selected" : ""}
                                onClick={() => setFilter(status)}
                            >
                                {status}
                            </button>
                        )
                    )}
                </div>

                <div className="inventory-list">
                    {filteredItems.length === 0 ? (
                        <p className="inventory-empty">
                            No food items found.
                        </p>
                    ) : (
                        filteredItems.map((item) => {
                            const status = getStatus(item.expiry);

                            return (
                                <div className="inventory-row" key={item.id}>
                                    <div className="inventory-food-icon">
                                        <Package size={21} />
                                    </div>

                                    <div className="inventory-food-info">
                                        <strong>{item.name}</strong>
                                        <small>
                                            {item.category} · {item.quantity} {item.unit}
                                        </small>
                                    </div>

                                    <div className="inventory-expiry">
                                        <small>Expiry date</small>
                                        <strong>{item.expiry}</strong>
                                    </div>

                                    <span className={`inventory-status ${status === "Fresh"
                                        ? "fresh"
                                        : status === "Expired"
                                            ? "expired"
                                            : "expiring"
                                        }`}>
                                        {status}
                                    </span>

                                    <button
                                        className="delete-food"
                                        onClick={() => deleteItem(item.id)}
                                        aria-label={`Delete ${item.name}`}
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}

export default FoodInventory;
