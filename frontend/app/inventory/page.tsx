"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "../components/Nav";
import { authCheck } from "../../utils/authCheck";
import {
  apiFetch,
  ensureIngredient,
  RecipeIngredient,
  InventoryItem,
  BackendIngredient,
} from "../../utils/api";

export default function InventoryPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [ingredientOptions, setIngredientOptions] = useState<
    BackendIngredient[]
  >([]);

  const [newIng, setNewIng] = useState({
    ingredient_type: "",
    quantity_required: 1,
    unit: "g",
  });

  const [showAdd, setShowAdd] = useState(false);
  const [newItem, setNewItem] = useState({
    ingredient_type: "",
    current_quantity: 1,
  });
  const [message, setMessage] = useState("");

  const loadInventory = async () => {
    const rows = await apiFetch<InventoryItem[]>("home_inventory/");
    setItems(rows);
  };

  useEffect(() => {
    (async () => {
      try {
        await authCheck();
        const [, ingredientRows] = await Promise.all([
          loadInventory(),
          apiFetch<BackendIngredient[]>("ingredients/"),
        ]);
        setIngredientOptions(ingredientRows);
        setAuthorized(true);
      } catch (error) {
        console.log(error);
        if (error instanceof Error && error.message.includes("authenticated")) {
          router.push("/");
        } else {
          setMessage("Could not load inventory.");
          setAuthorized(true);
        }
      }
    })();
  }, [router]);

  if (!authorized) {
    return null;
  }

  const filtered = items.filter((item) =>
    item.ingredient_type.toLowerCase().includes(search.toLowerCase()),
  );

  const handleAdd = async () => {
    if (!newIng.ingredient_type.trim()) return;
    setMessage("");
    try {
      const ingredientType = await ensureIngredient(newIng.ingredient_type);
      await apiFetch("home_inventory/", {
        method: "POST",
        json: {
          ingredient_type: ingredientType,
          current_quantity: newItem.current_quantity,
        },
      });
      setNewIng({ ingredient_type: "", quantity_required: 1, unit: "g" });
      setNewItem({ ingredient_type: "", current_quantity: 1 });
      setShowAdd(false);
      await loadInventory();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not add ingredient.",
      );
    }
  };

  const addIngredient = () => {
    if (!newIng.ingredient_type.trim()) return;
    setIngredients((current) => [
      ...current,
      { ...newIng, ingredient_type: newIng.ingredient_type.trim() },
    ]);
    setNewIng({ ingredient_type: "", quantity_required: 1, unit: "g" });
  };

  const handleDelete = async (ingredientType: string) => {
    setMessage("");
    try {
      await apiFetch("home_inventory/", {
        method: "DELETE",
        json: { ingredient_type: ingredientType },
      });
      setItems((current) =>
        current.filter((item) => item.ingredient_type !== ingredientType),
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not remove ingredient.",
      );
    }
  };

  const handleQuantityChange = async (item: InventoryItem, delta: number) => {
    const nextQuantity = Math.max(0, item.current_quantity + delta);
    setItems((current) =>
      current.map((currentItem) =>
        currentItem.ingredient_type === item.ingredient_type
          ? { ...currentItem, current_quantity: nextQuantity }
          : currentItem,
      ),
    );
    try {
      await apiFetch("home_inventory/", {
        method: "PUT",
        json: {
          ingredient_type: item.ingredient_type,
          current_quantity: nextQuantity,
        },
      });
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not update quantity.",
      );
      await loadInventory();
    }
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
        <div className="animate-fade-up" style={headerStyle}>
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
            {message && (
              <p style={{ color: "var(--accent-red)", marginTop: "0.5rem" }}>
                {message}
              </p>
            )}
          </div>
          <button onClick={() => setShowAdd(!showAdd)} style={btnPrimary}>
            + Add Ingredient
          </button>
        </div>

        {showAdd && (
          <div className="animate-scale-in" style={addPanelStyle}>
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
                list="recipe-ingredient-options"
                placeholder="Select or type ingredient"
                value={newIng.ingredient_type}
                onChange={(event) =>
                  setNewIng((current) => ({
                    ...current,
                    ingredient_type: event.target.value,
                  }))
                }
                style={{ ...inputStyle, flex: "2 1 160px" }}
                onKeyDown={(event) => event.key === "Enter" && addIngredient()}
              />
              <datalist id="recipe-ingredient-options">
                {ingredientOptions.map((ingredient) => (
                  <option
                    key={ingredient.ingredient_id || ingredient.ingredient_type}
                    value={ingredient.ingredient_type}
                  />
                ))}
              </datalist>
              <input
                type="number"
                min={0}
                step={1}
                placeholder="Qty"
                value={newItem.current_quantity}
                onChange={(event) =>
                  setNewItem((current) => ({
                    ...current,
                    current_quantity: Number(event.target.value),
                  }))
                }
                style={{ ...inputStyle, flex: "1 1 90px" }}
              />
              <button onClick={handleAdd} style={btnPrimary}>
                Add
              </button>
              <button onClick={() => setShowAdd(false)} style={btnSecondary}>
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="animate-fade-up delay-1" style={toolbarStyle}>
          <input
            placeholder="Search ingredients..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            style={{ ...inputStyle, flex: "1 1 220px" }}
          />
        </div>

        <div className="animate-fade-up delay-3" style={tableStyle}>
          <div style={tableHeaderStyle}>
            {["Ingredient", "Quantity", "", ""].map((heading, index) => (
              <HeaderCell key={index}>{heading}</HeaderCell>
            ))}
          </div>
          {filtered.map((item, index) => (
            <div
              key={item.ingredient_type}
              style={{
                ...tableRowStyle,
                borderBottom:
                  index < filtered.length - 1
                    ? "1px solid var(--border)"
                    : "none",
              }}
            >
              <div style={{ fontWeight: 500 }}>{item.ingredient_type}</div>
              <div style={{ fontWeight: 500 }}>{item.current_quantity}</div>
              <div
                style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}
              >
                <button
                  onClick={() => handleQuantityChange(item, -1)}
                  style={qtyBtn}
                >
                  −
                </button>
                <button
                  onClick={() => handleQuantityChange(item, 1)}
                  style={qtyBtn}
                >
                  +
                </button>
              </div>
              <button
                onClick={() => handleDelete(item.ingredient_type)}
                style={removeStyle}
              >
                Remove
              </button>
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

function HeaderCell({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        fontSize: "0.75rem",
        fontWeight: 600,
        color: "var(--text-muted)",
        textTransform: "uppercase",
        letterSpacing: "0.05em",
      }}
    >
      {children}
    </div>
  );
}

const headerStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "flex-end",
  justifyContent: "space-between",
  gap: "1rem",
  marginBottom: "2rem",
};
const toolbarStyle: React.CSSProperties = {
  display: "flex",
  gap: "1rem",
  marginBottom: "1.5rem",
  flexWrap: "wrap",
};
const inputStyle: React.CSSProperties = {
  padding: "0.7rem 1rem",
  border: "1.5px solid var(--border)",
  borderRadius: "8px",
  background: "var(--bg-primary)",
  color: "var(--text-primary)",
  fontSize: "0.9rem",
  fontFamily: "'DM Sans', sans-serif",
  outline: "none",
  width: "100%",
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
  ...btnPrimary,
  background: "var(--bg-secondary)",
  color: "var(--text-secondary)",
  border: "1.5px solid var(--border)",
};
const addPanelStyle: React.CSSProperties = {
  background: "var(--bg-card)",
  border: "1px solid var(--accent-green)",
  borderRadius: "var(--radius-lg)",
  padding: "1.5rem",
  marginBottom: "1.5rem",
  boxShadow: "var(--shadow-md)",
};

const tableStyle: React.CSSProperties = {
  background: "var(--bg-card)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-lg)",
  overflow: "hidden",
  boxShadow: "var(--shadow-sm)",
};
const tableHeaderStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(180px, 1fr) 120px 120px 120px",
  padding: "0.75rem 1.5rem",
  borderBottom: "1px solid var(--border)",
  background: "var(--bg-secondary)",
};
const tableRowStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(180px, 1fr) 120px 120px 120px",
  padding: "1rem 1.5rem",
  alignItems: "center",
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
};
const removeStyle: React.CSSProperties = {
  padding: "0.35rem 0.75rem",
  borderRadius: "6px",
  background: "#fef2f0",
  color: "var(--accent-red)",
  border: "none",
  fontSize: "0.8rem",
  cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif",
};
