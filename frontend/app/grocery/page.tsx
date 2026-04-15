"use client";
import { useState, useEffect } from "react";
import Nav from "../components/Nav";
import { useRouter } from "next/navigation";
import { authCheck } from "../../utils/authCheck";

type GroceryItem = {
  id: number;
  ingredient_name: string;
  qty_needed: number;
  unit: string;
  checked: boolean;
  recipe_name?: string;
};

const MOCK: GroceryItem[] = [
  {
    id: 1,
    ingredient_name: "Ground Beef",
    qty_needed: 500,
    unit: "g",
    checked: false,
    recipe_name: "Spaghetti Bolognese",
  },
  {
    id: 2,
    ingredient_name: "Spaghetti",
    qty_needed: 400,
    unit: "g",
    checked: false,
    recipe_name: "Spaghetti Bolognese",
  },
  {
    id: 3,
    ingredient_name: "Tomato Paste",
    qty_needed: 2,
    unit: "cans",
    checked: false,
    recipe_name: "Spaghetti Bolognese",
  },
  {
    id: 4,
    ingredient_name: "Bell Pepper",
    qty_needed: 2,
    unit: "whole",
    checked: true,
    recipe_name: "Chicken Stir Fry",
  },
  {
    id: 5,
    ingredient_name: "Chicken Breast",
    qty_needed: 300,
    unit: "g",
    checked: false,
    recipe_name: "Chicken Stir Fry",
  },
  {
    id: 6,
    ingredient_name: "Bananas",
    qty_needed: 3,
    unit: "whole",
    checked: false,
    recipe_name: "Banana Bread",
  },
  {
    id: 7,
    ingredient_name: "Baking Soda",
    qty_needed: 1,
    unit: "tsp",
    checked: true,
    recipe_name: "Banana Bread",
  },
];

export default function GroceryPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [items, setItems] = useState<GroceryItem[]>(MOCK);
  const [newItem, setNewItem] = useState({
    ingredient_name: "",
    qty_needed: 1,
    unit: "g",
  });
  const [showAdd, setShowAdd] = useState(false);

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

  const toggle = (id: number) =>
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)),
    );

  const remove = (id: number) =>
    setItems((prev) => prev.filter((i) => i.id !== id));

  const clearChecked = () => setItems((prev) => prev.filter((i) => !i.checked));

  const handleAdd = () => {
    if (!newItem.ingredient_name.trim()) return;
    setItems((prev) => [
      ...prev,
      { ...newItem, id: Date.now(), checked: false },
    ]);
    setNewItem({ ingredient_name: "", qty_needed: 1, unit: "g" });
    setShowAdd(false);
  };

  const unchecked = items.filter((i) => !i.checked);
  const checked = items.filter((i) => i.checked);

  // Group unchecked by recipe
  const byRecipe = unchecked.reduce<Record<string, GroceryItem[]>>(
    (acc, item) => {
      const key = item.recipe_name || "Manually Added";
      acc[key] = [...(acc[key] || []), item];
      return acc;
    },
    {},
  );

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

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <Nav />
      <main
        style={{
          maxWidth: "800px",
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
              {unchecked.length} item{unchecked.length !== 1 ? "s" : ""}{" "}
              remaining
            </p>
            <h1 style={{ fontSize: "2.2rem", fontWeight: 700 }}>
              Grocery List
            </h1>
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            {checked.length > 0 && (
              <button
                onClick={clearChecked}
                style={{
                  padding: "0.65rem 1.1rem",
                  borderRadius: "10px",
                  border: "1.5px solid var(--border)",
                  background: "var(--bg-card)",
                  color: "var(--text-secondary)",
                  fontSize: "0.85rem",
                  fontWeight: 500,
                  cursor: "pointer",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                Clear done ({checked.length})
              </button>
            )}
            <button
              onClick={() => setShowAdd(!showAdd)}
              style={{
                background: "var(--accent-green)",
                color: "#fff",
                border: "none",
                padding: "0.65rem 1.25rem",
                borderRadius: "10px",
                fontSize: "0.875rem",
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              + Add Item
            </button>
          </div>
        </div>

        {/* Progress bar */}
        {items.length > 0 && (
          <div
            className="animate-fade-up delay-1"
            style={{ marginBottom: "2rem" }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: "0.4rem",
              }}
            >
              <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                Progress
              </span>
              <span
                style={{
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: "var(--accent-green)",
                }}
              >
                {checked.length}/{items.length}
              </span>
            </div>
            <div
              style={{
                height: "8px",
                background: "var(--bg-secondary)",
                borderRadius: "4px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  borderRadius: "4px",
                  background:
                    "linear-gradient(90deg, var(--accent-green), var(--accent-green-light))",
                  width: `${(checked.length / items.length) * 100}%`,
                  transition: "width 0.4s ease",
                }}
              />
            </div>
          </div>
        )}

        {/* Add item form */}
        {showAdd && (
          <div
            className="animate-scale-in"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--accent-green)",
              borderRadius: "var(--radius-lg)",
              padding: "1.25rem",
              marginBottom: "1.5rem",
              boxShadow: "var(--shadow-md)",
            }}
          >
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <input
                placeholder="Item name"
                value={newItem.ingredient_name}
                onChange={(e) =>
                  setNewItem((n) => ({ ...n, ingredient_name: e.target.value }))
                }
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                style={{ ...inputStyle, flex: "2 1 160px" }}
                onFocus={(e) =>
                  (e.target.style.borderColor = "var(--accent-green)")
                }
                onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
              />
              <input
                type="number"
                min={0.1}
                step={0.1}
                value={newItem.qty_needed}
                onChange={(e) =>
                  setNewItem((n) => ({
                    ...n,
                    qty_needed: Number(e.target.value),
                  }))
                }
                style={{ ...inputStyle, flex: "1 1 70px" }}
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
                  ✕
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Grouped by recipe */}
        <div
          style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}
        >
          {Object.entries(byRecipe).map(([recipeName, recipeItems], gi) => (
            <div
              key={recipeName}
              className={`animate-fade-up delay-${Math.min(gi + 2, 6)}`}
            >
              <p
                style={{
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.07em",
                  marginBottom: "0.6rem",
                }}
              >
                {recipeName}
              </p>
              <div
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-lg)",
                  overflow: "hidden",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                {recipeItems.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "1rem",
                      padding: "1rem 1.25rem",
                      borderBottom:
                        idx < recipeItems.length - 1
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
                    {/* Checkbox */}
                    <button
                      onClick={() => toggle(item.id)}
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: "6px",
                        flexShrink: 0,
                        border: `2px solid ${item.checked ? "var(--accent-green)" : "var(--border)"}`,
                        background: item.checked
                          ? "var(--accent-green)"
                          : "transparent",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#fff",
                        fontSize: "0.75rem",
                        transition: "all 0.15s",
                      }}
                    >
                      {item.checked ? "✓" : ""}
                    </button>

                    <div style={{ flex: 1 }}>
                      <p
                        style={{
                          fontWeight: 500,
                          fontSize: "0.95rem",
                          textDecoration: item.checked
                            ? "line-through"
                            : "none",
                          color: item.checked
                            ? "var(--text-muted)"
                            : "var(--text-primary)",
                          transition: "all 0.15s",
                        }}
                      >
                        {item.ingredient_name}
                      </p>
                    </div>

                    <span
                      style={{
                        fontSize: "0.85rem",
                        color: "var(--text-muted)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {item.qty_needed} {item.unit}
                    </span>

                    <button
                      onClick={() => remove(item.id)}
                      style={{
                        background: "none",
                        border: "none",
                        color: "var(--text-muted)",
                        cursor: "pointer",
                        fontSize: "0.9rem",
                        padding: "0.2rem 0.4rem",
                        borderRadius: "4px",
                        opacity: 0.6,
                        transition: "opacity 0.15s",
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.opacity = "1")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.opacity = "0.6")
                      }
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Checked items (completed) */}
          {checked.length > 0 && (
            <div className="animate-fade-in">
              <p
                style={{
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.07em",
                  marginBottom: "0.6rem",
                }}
              >
                Done ✓
              </p>
              <div
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-lg)",
                  overflow: "hidden",
                  opacity: 0.7,
                }}
              >
                {checked.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "1rem",
                      padding: "0.85rem 1.25rem",
                      borderBottom:
                        idx < checked.length - 1
                          ? "1px solid var(--border)"
                          : "none",
                    }}
                  >
                    <button
                      onClick={() => toggle(item.id)}
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: "6px",
                        flexShrink: 0,
                        border: "2px solid var(--accent-green)",
                        background: "var(--accent-green)",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#fff",
                        fontSize: "0.75rem",
                      }}
                    >
                      ✓
                    </button>
                    <p
                      style={{
                        flex: 1,
                        fontWeight: 400,
                        color: "var(--text-muted)",
                        textDecoration: "line-through",
                        fontSize: "0.9rem",
                      }}
                    >
                      {item.ingredient_name}
                    </p>
                    <span
                      style={{
                        fontSize: "0.82rem",
                        color: "var(--text-muted)",
                      }}
                    >
                      {item.qty_needed} {item.unit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {items.length === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: "4rem 2rem",
                color: "var(--text-muted)",
              }}
            >
              <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>◎</div>
              <p
                style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: "1.2rem",
                  marginBottom: "0.5rem",
                }}
              >
                Your list is empty
              </p>
              <p style={{ fontSize: "0.9rem" }}>
                Add recipes or items manually to get started
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "0.65rem 1rem",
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
  padding: "0.65rem 1rem",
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
  padding: "0.65rem 1.1rem",
  borderRadius: "8px",
  background: "var(--accent-green)",
  color: "#fff",
  border: "none",
  fontSize: "0.875rem",
  fontWeight: 600,
  cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif",
  whiteSpace: "nowrap",
};
const btnSecondary: React.CSSProperties = {
  padding: "0.65rem 0.9rem",
  borderRadius: "8px",
  background: "var(--bg-secondary)",
  color: "var(--text-secondary)",
  border: "1.5px solid var(--border)",
  fontSize: "0.875rem",
  cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif",
};
