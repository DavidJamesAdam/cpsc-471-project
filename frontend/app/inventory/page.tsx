"use client";
import { useState, useEffect } from "react";
import Nav from "../components/Nav";
import { useRouter } from "next/navigation";
import { authCheck } from "../../utils/authCheck";

type InventoryItem = {
  id: number;
  ingredient_name: string;
  ingredient_type: string;
  current_quantity: number;
  unit: string;
};

const MOCK: InventoryItem[] = [
  {
    id: 1,
    ingredient_name: "Olive Oil",
    ingredient_type: "Condiment",
    current_quantity: 500,
    unit: "ml",
  },
  {
    id: 2,
    ingredient_name: "Garlic",
    ingredient_type: "Produce",
    current_quantity: 6,
    unit: "cloves",
  },
  {
    id: 3,
    ingredient_name: "Onion",
    ingredient_type: "Produce",
    current_quantity: 3,
    unit: "whole",
  },
  {
    id: 4,
    ingredient_name: "Ground Beef",
    ingredient_type: "Meat",
    current_quantity: 250,
    unit: "g",
  },
  {
    id: 5,
    ingredient_name: "Flour",
    ingredient_type: "Dry Goods",
    current_quantity: 1,
    unit: "kg",
  },
  {
    id: 6,
    ingredient_name: "Eggs",
    ingredient_type: "Dairy",
    current_quantity: 6,
    unit: "whole",
  },
  {
    id: 7,
    ingredient_name: "Butter",
    ingredient_type: "Dairy",
    current_quantity: 200,
    unit: "g",
  },
  {
    id: 8,
    ingredient_name: "Soy Sauce",
    ingredient_type: "Condiment",
    current_quantity: 300,
    unit: "ml",
  },
];

const TYPES = [
  "Produce",
  "Meat",
  "Dairy",
  "Dry Goods",
  "Condiment",
  "Spice",
  "Frozen",
  "Other",
];
const UNITS = [
  "g",
  "kg",
  "ml",
  "L",
  "tsp",
  "tbsp",
  "cup",
  "oz",
  "lb",
  "whole",
  "cloves",
  "cans",
  "slices",
];

const typeColor: Record<string, string> = {
  Produce: "#4a6741",
  Meat: "#b54a3a",
  Dairy: "#c4832a",
  "Dry Goods": "#6b6456",
  Condiment: "#2a7a8a",
  Spice: "#7a4a8a",
  Frozen: "#4a6a9a",
  Other: "#a89e8e",
};

export default function InventoryPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [items, setItems] = useState<InventoryItem[]>(MOCK);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [newItem, setNewItem] = useState({
    ingredient_name: "",
    ingredient_type: "Produce",
    current_quantity: 1,
    unit: "g",
  });

  const allTypes = [
    "All",
    ...Array.from(new Set(items.map((i) => i.ingredient_type))),
  ];
  const filtered = items.filter(
    (i) =>
      (filterType === "All" || i.ingredient_type === filterType) &&
      i.ingredient_name.toLowerCase().includes(search.toLowerCase()),
  );

  useEffect(() => {
    (async () => {
      try {
        await authCheck();
        setAuthorized(true);
      } catch (e) {
        // Not authenticated
        console.log(e);
        router.push("/");
      }
    })();
  }, [router]);

  if (!authorized) {
    return null;
  }

  const handleAdd = () => {
    if (!newItem.ingredient_name.trim()) return;
    setItems((prev) => [...prev, { ...newItem, id: Date.now() }]);
    setNewItem({
      ingredient_name: "",
      ingredient_type: "Produce",
      current_quantity: 1,
      unit: "g",
    });
    setShowAdd(false);
  };

  const handleDelete = (id: number) =>
    setItems((prev) => prev.filter((i) => i.id !== id));

  const handleQuantityChange = (id: number, delta: number) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? { ...i, current_quantity: Math.max(0, i.current_quantity + delta) }
          : i,
      ),
    );
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <Nav />
      <main
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          padding: "80px 2rem 3rem",
        }}
      >
        <div
          className="animate-fade-up"
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            marginBottom: "2rem",
          }}
        >
          <div>
            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "0.875rem",
                marginBottom: "0.25rem",
              }}
            >
              Home Inventory
            </p>
            <h1 style={{ fontSize: "2.2rem", fontWeight: 700 }}>Ingredients</h1>
          </div>
          <button
            onClick={() => setShowAdd(!showAdd)}
            style={{
              background: "var(--accent-green)",
              color: "#fff",
              border: "none",
              padding: "0.75rem 1.5rem",
              borderRadius: "10px",
              fontSize: "0.9rem",
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "'DM Sans', sans-serif",
              transition: "background 0.15s",
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.background = "var(--accent-green-light)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = "var(--accent-green)")
            }
          >
            + Add Ingredient
          </button>
        </div>

        {/* Add ingredient form */}
        {showAdd && (
          <div
            className="animate-scale-in"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--accent-green)",
              borderRadius: "var(--radius-lg)",
              padding: "1.5rem",
              marginBottom: "1.5rem",
              boxShadow: "var(--shadow-md)",
            }}
          >
            <h3
              style={{
                fontFamily: "'Playfair Display', serif",
                marginBottom: "1rem",
              }}
            >
              Add to Inventory
            </h3>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <input
                placeholder="Ingredient name"
                value={newItem.ingredient_name}
                onChange={(e) =>
                  setNewItem((n) => ({ ...n, ingredient_name: e.target.value }))
                }
                style={{ ...inputStyle, flex: "2 1 160px" }}
                onFocus={(e) =>
                  (e.target.style.borderColor = "var(--accent-green)")
                }
                onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
              />
              <select
                value={newItem.ingredient_type}
                onChange={(e) =>
                  setNewItem((n) => ({ ...n, ingredient_type: e.target.value }))
                }
                style={{ ...selectStyle, flex: "1 1 120px" }}
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                step={0.1}
                placeholder="Qty"
                value={newItem.current_quantity}
                onChange={(e) =>
                  setNewItem((n) => ({
                    ...n,
                    current_quantity: Number(e.target.value),
                  }))
                }
                style={{ ...inputStyle, flex: "1 1 80px" }}
                onFocus={(e) =>
                  (e.target.style.borderColor = "var(--accent-green)")
                }
                onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
              />
              <select
                value={newItem.unit}
                onChange={(e) =>
                  setNewItem((n) => ({ ...n, unit: e.target.value }))
                }
                style={{ ...selectStyle, flex: "1 1 80px" }}
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button onClick={handleAdd} style={btnPrimary}>
                  Add
                </button>
                <button onClick={() => setShowAdd(false)} style={btnSecondary}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Search + filter */}
        <div
          className="animate-fade-up delay-1"
          style={{
            display: "flex",
            gap: "1rem",
            marginBottom: "1.5rem",
            flexWrap: "wrap",
          }}
        >
          <input
            placeholder="Search ingredients…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ ...inputStyle, flex: "1 1 220px" }}
            onFocus={(e) =>
              (e.target.style.borderColor = "var(--accent-green)")
            }
            onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
          />
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {allTypes.map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                style={{
                  padding: "0.5rem 0.9rem",
                  borderRadius: "8px",
                  border: "1.5px solid",
                  borderColor:
                    filterType === t
                      ? typeColor[t] || "var(--accent-green)"
                      : "var(--border)",
                  background:
                    filterType === t
                      ? (typeColor[t] || "var(--accent-green)") + "18"
                      : "var(--bg-card)",
                  color:
                    filterType === t
                      ? typeColor[t] || "var(--accent-green)"
                      : "var(--text-secondary)",
                  fontSize: "0.82rem",
                  fontWeight: 500,
                  cursor: "pointer",
                  fontFamily: "'DM Sans', sans-serif",
                  transition: "all 0.15s",
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div
          className="animate-fade-up delay-2"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
            gap: "1rem",
            marginBottom: "2rem",
          }}
        >
          {Array.from(new Set(items.map((i) => i.ingredient_type))).map(
            (type) => {
              const count = items.filter(
                (i) => i.ingredient_type === type,
              ).length;
              return (
                <div
                  key={type}
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius)",
                    padding: "1rem",
                    borderTop: `3px solid ${typeColor[type] || "var(--accent-green)"}`,
                  }}
                >
                  <p
                    style={{
                      fontSize: "1.5rem",
                      fontWeight: 700,
                      fontFamily: "'Playfair Display', serif",
                    }}
                  >
                    {count}
                  </p>
                  <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    {type}
                  </p>
                </div>
              );
            },
          )}
        </div>

        {/* Items table */}
        <div
          className="animate-fade-up delay-3"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-lg)",
            overflow: "hidden",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 120px 140px 120px 120px",
              padding: "0.75rem 1.5rem",
              borderBottom: "1px solid var(--border)",
              background: "var(--bg-secondary)",
            }}
          >
            {["Ingredient", "Type", "Quantity", "", ""].map((h, i) => (
              <div
                key={i}
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                {h}
              </div>
            ))}
          </div>
          {filtered.map((item, idx) => (
            <div
              key={item.id}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 120px 140px 120px 120px",
                padding: "1rem 1.5rem",
                alignItems: "center",
                borderBottom:
                  idx < filtered.length - 1
                    ? "1px solid var(--border)"
                    : "none",
                transition: "background 0.12s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "var(--bg-secondary)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "transparent")
              }
            >
              <div style={{ fontWeight: 500 }}>{item.ingredient_name}</div>
              <div>
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    padding: "0.2rem 0.6rem",
                    borderRadius: "20px",
                    background:
                      (typeColor[item.ingredient_type] || "#888") + "18",
                    color: typeColor[item.ingredient_type] || "#888",
                  }}
                >
                  {item.ingredient_type}
                </span>
              </div>
              <div style={{ fontWeight: 500 }}>
                {item.current_quantity}{" "}
                <span
                  style={{
                    color: "var(--text-muted)",
                    fontWeight: 400,
                    fontSize: "0.875rem",
                  }}
                >
                  {item.unit}
                </span>
              </div>
              <div
                style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}
              >
                <button
                  onClick={() => handleQuantityChange(item.id, -1)}
                  style={qtyBtn}
                >
                  −
                </button>
                <button
                  onClick={() => handleQuantityChange(item.id, 1)}
                  style={qtyBtn}
                >
                  +
                </button>
              </div>
              <div>
                <button
                  onClick={() => handleDelete(item.id)}
                  style={{
                    padding: "0.35rem 0.75rem",
                    borderRadius: "6px",
                    background: "#fef2f0",
                    color: "var(--accent-red)",
                    border: "none",
                    fontSize: "0.8rem",
                    cursor: "pointer",
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: "3rem",
                color: "var(--text-muted)",
              }}
            >
              No ingredients found
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "0.7rem 1rem",
  border: "1.5px solid var(--border)",
  borderRadius: "8px",
  background: "var(--bg-primary)",
  color: "var(--text-primary)",
  fontSize: "0.9rem",
  fontFamily: "'DM Sans', sans-serif",
  outline: "none",
  transition: "border-color 0.15s",
  width: "100%",
};
const selectStyle: React.CSSProperties = {
  padding: "0.7rem 1rem",
  border: "1.5px solid var(--border)",
  borderRadius: "8px",
  background: "var(--bg-primary)",
  color: "var(--text-primary)",
  fontSize: "0.9rem",
  fontFamily: "'DM Sans', sans-serif",
  outline: "none",
  cursor: "pointer",
};
const btnPrimary: React.CSSProperties = {
  padding: "0.7rem 1.25rem",
  borderRadius: "8px",
  background: "var(--accent-green)",
  color: "#fff",
  border: "none",
  fontSize: "0.875rem",
  fontWeight: 600,
  cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif",
};
const btnSecondary: React.CSSProperties = {
  padding: "0.7rem 1.25rem",
  borderRadius: "8px",
  background: "var(--bg-secondary)",
  color: "var(--text-secondary)",
  border: "1.5px solid var(--border)",
  fontSize: "0.875rem",
  fontWeight: 500,
  cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif",
};
const qtyBtn: React.CSSProperties = {
  width: 28,
  height: 28,
  borderRadius: "6px",
  border: "1.5px solid var(--border)",
  background: "var(--bg-secondary)",
  color: "var(--text-primary)",
  fontSize: "1rem",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontFamily: "'DM Sans', sans-serif",
};
