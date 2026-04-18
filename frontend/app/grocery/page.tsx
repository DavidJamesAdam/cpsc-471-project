"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "../components/Nav";
import { authCheck } from "../../utils/authCheck";
import {
  apiFetch,
  BackendIngredient,
  ensureIngredient,
  GroceryListWithItems,
  RecipeIngredient,
} from "../../utils/api";

type GroceryItem = {
  id: string;
  ingredient_name: string;
  qty_needed: number;
  checked: boolean;
};

export default function GroceryPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [ingredientOptions, setIngredientOptions] = useState<
    BackendIngredient[]
  >([]);
  const [checkedById, setCheckedById] = useState<Record<string, boolean>>(
    () => {
      if (typeof window === "undefined") return {};
      try {
        return JSON.parse(localStorage.getItem("groceryChecked") || "{}");
      } catch {
        return {};
      }
    },
  );
  const [newItem, setNewItem] = useState({
    ingredient_name: "",
    qty_needed: 1,
  });
  const [showAdd, setShowAdd] = useState(false);
  const [message, setMessage] = useState("");
  const [newlyAddedId, setNewlyAddedId] = useState<string | null>(null);
  const [newIng, setNewIng] = useState({
    ingredient_type: "",
    quantity_required: 1,
    unit: "g",
  });

  const loadGrocery = async () => {
    const [list, ingredients] = await Promise.all([
      apiFetch<GroceryListWithItems>("grocery-list/"),
      apiFetch<BackendIngredient[]>("ingredients/"),
    ]);
    const ingredientById = new Map(
      ingredients.map((ingredient) => [
        ingredient.ingredient_id,
        ingredient.ingredient_type,
      ]),
    );
    setItems(
      list.grocery_list_items.map((item) => ({
        id: item.grocery_item_id,
        ingredient_name:
          ingredientById.get(item.ingredient_id) || "Unknown ingredient",
        qty_needed: item.qty_needed || 0,
        checked: Boolean(checkedById[item.grocery_item_id]),
      })),
    );
  };

  const addIngredient = () => {
    if (!newIng.ingredient_type.trim()) return;
    setIngredients((current) => [
      ...current,
      { ...newIng, ingredient_type: newIng.ingredient_type.trim() },
    ]);
    setNewIng({ ingredient_type: "", quantity_required: 1, unit: "g" });
  };

  useEffect(() => {
    (async () => {
      try {
        await authCheck();
        const [, ingredientRows] = await Promise.all([
          loadGrocery(),
          apiFetch<BackendIngredient[]>("ingredients/"),
        ]);
        setIngredientOptions(ingredientRows);
        setAuthorized(true);
      } catch (error) {
        console.log(error);
        if (error instanceof Error && error.message.includes("authenticated")) {
          router.push("/");
        } else {
          setMessage("Could not load grocery list.");
          setAuthorized(true);
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  useEffect(() => {
    setItems((current) =>
      current.map((item) => ({
        ...item,
        checked: Boolean(checkedById[item.id]),
      })),
    );
  }, [checkedById]);

  useEffect(() => {
    localStorage.setItem("groceryChecked", JSON.stringify(checkedById));
  }, [checkedById]);

  const unchecked = items.filter((item) => !item.checked);
  const checked = items.filter((item) => item.checked);
  const progressWidth = useMemo(
    () => (items.length ? `${(checked.length / items.length) * 100}%` : "0%"),
    [checked.length, items.length],
  );

  if (!authorized) {
    return null;
  }

  const toggle = (id: string) => {
    setCheckedById((current) => ({ ...current, [id]: !current[id] }));
  };

  const remove = async (item: GroceryItem) => {
    setMessage("");
    try {
      await apiFetch("grocery-list/items/", {
        method: "DELETE",
        json: { ingredient_type: item.ingredient_name },
      });
      setItems((current) =>
        current.filter((currentItem) => currentItem.id !== item.id),
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not remove item.",
      );
    }
  };

  const updateQuantity = async (item: GroceryItem, delta: number) => {
    const nextQuantity = Math.max(1, item.qty_needed + delta);
    setItems((current) =>
      current.map((currentItem) =>
        currentItem.id === item.id
          ? { ...currentItem, qty_needed: nextQuantity }
          : currentItem,
      ),
    );
    setMessage("");
    try {
      await apiFetch("grocery-list/items/", {
        method: "PUT",
        json: {
          ingredient_type: item.ingredient_name,
          qty_needed: nextQuantity,
        },
      });
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not update item.",
      );
      await loadGrocery();
    }
  };

  const clearChecked = async () => {
    const checkedItems = items.filter((item) => item.checked);

    // 1) Add each checked item to home inventory
    await Promise.all(
      checkedItems.map((item) =>
        apiFetch("home_inventory/", {
          method: "POST",
          json: {
            ingredient_type: item.ingredient_name,
            current_quantity: item.qty_needed,
          },
        }).catch(() => {
          // 409 = already in inventory, safe to ignore
        }),
      ),
    );

    // 2) Then remove them from grocery list (existing logic)
    await Promise.all(checkedItems.map(remove));
    setCheckedById({});
  };

  const clearAll = async () => {
    setMessage("");
    try {
      await apiFetch("grocery-list/items/clear/", {
        method: "DELETE",
      });
      setItems([]);
      setCheckedById({});
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not clear grocery list.",
      );
    }
  };

  const handleAdd = async () => {
    if (!newIng.ingredient_type.trim()) return;
    setMessage("");
    try {
      const ingredientType = await ensureIngredient(newIng.ingredient_type);
      await apiFetch("grocery-list/items", {
        method: "POST",
        json: {
          ingredient_type: ingredientType,
          qty_needed: newItem.qty_needed,
        },
      });
      setNewIng({ ingredient_type: "", quantity_required: 1, unit: "g" });
      setNewItem({ ingredient_name: "", qty_needed: 1 });
      setShowAdd(false);
      const oldIds = new Set(items.map((item) => item.id));
      await loadGrocery();
      setItems((current) => {
        const newItem = current.find((item) => !oldIds.has(item.id));
        if (newItem) {
          setNewlyAddedId(newItem.id);
          setTimeout(() => setNewlyAddedId(null), 600);
        }
        return current;
      });
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not add item.",
      );
    }
  };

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
        <div className="animate-fade-up" style={headerStyle}>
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
            {message && (
              <p style={{ color: "var(--accent-red)", marginTop: "0.5rem" }}>
                {message}
              </p>
            )}
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            {items.length > 0 && (
              <button onClick={clearAll} style={btnSecondary}>
                Clear all
              </button>
            )}
            {checked.length > 0 && (
              <button onClick={clearChecked} style={btnSecondary}>
                Clear done ({checked.length})
              </button>
            )}
            <button onClick={() => setShowAdd(!showAdd)} style={btnPrimary}>
              + Add Item
            </button>
          </div>
        </div>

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
            <div style={progressTrackStyle}>
              <div style={{ ...progressFillStyle, width: progressWidth }} />
            </div>
          </div>
        )}

        {showAdd && (
          <div className="animate-scale-in" style={addPanelStyle}>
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
                min={1}
                step={1}
                value={newItem.qty_needed}
                onChange={(event) =>
                  setNewItem((current) => ({
                    ...current,
                    qty_needed: Number(event.target.value),
                  }))
                }
                style={{ ...inputStyle, flex: "1 1 70px" }}
              />
              <button onClick={handleAdd} style={btnPrimary}>
                Add
              </button>
              <button onClick={() => setShowAdd(false)} style={btnSecondary}>
                ×
              </button>
            </div>
          </div>
        )}

        <div
          style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}
        >
          {unchecked.length > 0 && (
            <GroceryGroup
              title="To Buy"
              items={unchecked}
              toggle={toggle}
              remove={remove}
              updateQuantity={updateQuantity}
              newlyAddedId={newlyAddedId}
            />
          )}
          {checked.length > 0 && (
            <GroceryGroup
              title="Done"
              items={checked}
              toggle={toggle}
              remove={remove}
              updateQuantity={updateQuantity}
              muted
              newlyAddedId={newlyAddedId}
            />
          )}
          {items.length === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: "4rem 2rem",
                color: "var(--text-muted)",
              }}
            >
              <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>○</div>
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

function GroceryGroup({
  title,
  items,
  toggle,
  remove,
  updateQuantity,
  muted = false,
  newlyAddedId = null,
}: {
  title: string;
  items: GroceryItem[];
  toggle: (id: string) => void;
  remove: (item: GroceryItem) => void;
  updateQuantity: (item: GroceryItem, delta: number) => void;
  muted?: boolean;
  newlyAddedId?: string | null;
}) {
  return (
    <div className="animate-fade-up">
      <p style={groupTitleStyle}>{title}</p>
      <div style={{ ...listStyle, opacity: muted ? 0.7 : 1 }}>
        {items.map((item, index) => (
          <div
            key={item.id}
            className={
              item.id === newlyAddedId ? "animate-scale-in" : undefined
            }
            style={{
              ...itemRowStyle,
              borderBottom:
                index < items.length - 1 ? "1px solid var(--border)" : "none",
            }}
          >
            <button
              onClick={() => toggle(item.id)}
              style={{
                ...checkboxStyle,
                borderColor: item.checked
                  ? "var(--accent-green)"
                  : "var(--border)",
                background: item.checked
                  ? "var(--accent-green)"
                  : "transparent",
              }}
            >
              {item.checked ? "✓" : ""}
            </button>
            <p
              style={{
                flex: 1,
                fontWeight: item.checked ? 400 : 500,
                color: item.checked
                  ? "var(--text-muted)"
                  : "var(--text-primary)",
                textDecoration: item.checked ? "line-through" : "none",
                fontSize: "0.95rem",
              }}
            >
              {item.ingredient_name}
            </p>
            <div style={quantityControlStyle}>
              <button
                onClick={() => updateQuantity(item, -1)}
                style={quantityButtonStyle}
              >
                −
              </button>
              <span
                style={{
                  fontSize: "0.85rem",
                  color: "var(--text-muted)",
                  minWidth: 24,
                  textAlign: "center",
                }}
              >
                {item.qty_needed}
              </span>
              <button
                onClick={() => updateQuantity(item, 1)}
                style={quantityButtonStyle}
              >
                +
              </button>
            </div>
            <button onClick={() => remove(item)} style={deleteButtonStyle}>
              ×
            </button>
          </div>
        ))}
      </div>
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
const inputStyle: React.CSSProperties = {
  padding: "0.65rem 1rem",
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
  ...btnPrimary,
  background: "var(--bg-card)",
  color: "var(--text-secondary)",
  border: "1.5px solid var(--border)",
};
const progressTrackStyle: React.CSSProperties = {
  height: "8px",
  background: "var(--bg-secondary)",
  borderRadius: "4px",
  overflow: "hidden",
};
const progressFillStyle: React.CSSProperties = {
  height: "100%",
  borderRadius: "4px",
  background:
    "linear-gradient(90deg, var(--accent-green), var(--accent-green-light))",
  transition: "width 0.4s ease",
};
const addPanelStyle: React.CSSProperties = {
  background: "var(--bg-card)",
  border: "1px solid var(--accent-green)",
  borderRadius: "var(--radius-lg)",
  padding: "1.25rem",
  marginBottom: "1.5rem",
  boxShadow: "var(--shadow-md)",
};
const groupTitleStyle: React.CSSProperties = {
  fontSize: "0.78rem",
  fontWeight: 700,
  color: "var(--text-muted)",
  textTransform: "uppercase",
  letterSpacing: "0.07em",
  marginBottom: "0.6rem",
};
const listStyle: React.CSSProperties = {
  background: "var(--bg-card)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-lg)",
  overflow: "hidden",
  boxShadow: "var(--shadow-sm)",
};
const itemRowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "1rem",
  padding: "1rem 1.25rem",
};
const checkboxStyle: React.CSSProperties = {
  width: 24,
  height: 24,
  borderRadius: "6px",
  flexShrink: 0,
  border: "2px solid var(--border)",
  cursor: "pointer",
  color: "#fff",
  fontSize: "0.75rem",
};
const quantityControlStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "0.35rem",
};
const quantityButtonStyle: React.CSSProperties = {
  width: 26,
  height: 26,
  borderRadius: "6px",
  border: "1.5px solid var(--border)",
  background: "var(--bg-secondary)",
  color: "var(--text-primary)",
  cursor: "pointer",
  fontSize: "0.9rem",
  lineHeight: 1,
};
const deleteButtonStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "var(--text-muted)",
  cursor: "pointer",
  fontSize: "0.9rem",
  padding: "0.2rem 0.4rem",
  borderRadius: "4px",
};
