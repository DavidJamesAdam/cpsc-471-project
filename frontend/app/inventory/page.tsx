"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "../components/Nav";
import { authCheck } from "../../utils/authCheck";
import { apiFetch, ensureIngredient, InventoryItem } from "../../utils/api";

const TYPES = ["Produce", "Meat", "Dairy", "Dry Goods", "Condiment", "Spice", "Frozen", "Other"];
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
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [showAdd, setShowAdd] = useState(false);
  const [newItem, setNewItem] = useState({ ingredient_type: "", current_quantity: 1 });
  const [message, setMessage] = useState("");

  const loadInventory = async () => {
    const rows = await apiFetch<InventoryItem[]>("home_inventory/");
    setItems(rows);
  };

  useEffect(() => {
    (async () => {
      try {
        await authCheck();
        await loadInventory();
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

  const allTypes = ["All", ...Array.from(new Set([...TYPES, ...items.map((item) => item.ingredient_type)]))];
  const filtered = items.filter(
    (item) =>
      (filterType === "All" || item.ingredient_type === filterType) &&
      item.ingredient_type.toLowerCase().includes(search.toLowerCase()),
  );

  const handleAdd = async () => {
    if (!newItem.ingredient_type.trim()) return;
    setMessage("");
    try {
      const ingredientType = await ensureIngredient(newItem.ingredient_type);
      await apiFetch("home_inventory/", {
        method: "POST",
        json: {
          ingredient_type: ingredientType,
          current_quantity: newItem.current_quantity,
        },
      });
      setNewItem({ ingredient_type: "", current_quantity: 1 });
      setShowAdd(false);
      await loadInventory();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not add ingredient.");
    }
  };

  const handleDelete = async (ingredientType: string) => {
    setMessage("");
    try {
      await apiFetch("home_inventory/", {
        method: "DELETE",
        json: { ingredient_type: ingredientType },
      });
      setItems((current) => current.filter((item) => item.ingredient_type !== ingredientType));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove ingredient.");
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
        json: { ingredient_type: item.ingredient_type, current_quantity: nextQuantity },
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update quantity.");
      await loadInventory();
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <Nav />
      <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "80px 2rem 3rem" }}>
        <div className="animate-fade-up" style={headerStyle}>
          <div>
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: "0.25rem" }}>Home Inventory</p>
            <h1 style={{ fontSize: "2.2rem", fontWeight: 700 }}>Ingredients</h1>
            {message && <p style={{ color: "var(--accent-red)", marginTop: "0.5rem" }}>{message}</p>}
          </div>
          <button onClick={() => setShowAdd(!showAdd)} style={btnPrimary}>+ Add Ingredient</button>
        </div>

        {showAdd && (
          <div className="animate-scale-in" style={addPanelStyle}>
            <h3 style={{ fontFamily: "'Playfair Display', serif", marginBottom: "1rem" }}>Add to Inventory</h3>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <input placeholder="Ingredient name" value={newItem.ingredient_type} onChange={(event) => setNewItem((current) => ({ ...current, ingredient_type: event.target.value }))} style={{ ...inputStyle, flex: "2 1 180px" }} onKeyDown={(event) => event.key === "Enter" && handleAdd()} />
              <input type="number" min={0} step={1} placeholder="Qty" value={newItem.current_quantity} onChange={(event) => setNewItem((current) => ({ ...current, current_quantity: Number(event.target.value) }))} style={{ ...inputStyle, flex: "1 1 90px" }} />
              <button onClick={handleAdd} style={btnPrimary}>Add</button>
              <button onClick={() => setShowAdd(false)} style={btnSecondary}>Cancel</button>
            </div>
          </div>
        )}

        <div className="animate-fade-up delay-1" style={toolbarStyle}>
          <input placeholder="Search ingredients..." value={search} onChange={(event) => setSearch(event.target.value)} style={{ ...inputStyle, flex: "1 1 220px" }} />
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {allTypes.map((type) => (
              <button key={type} onClick={() => setFilterType(type)} style={{
                ...filterButtonStyle,
                borderColor: filterType === type ? typeColor[type] || "var(--accent-green)" : "var(--border)",
                background: filterType === type ? (typeColor[type] || "var(--accent-green)") + "18" : "var(--bg-card)",
                color: filterType === type ? typeColor[type] || "var(--accent-green)" : "var(--text-secondary)",
              }}>{type}</button>
            ))}
          </div>
        </div>

        <div className="animate-fade-up delay-2" style={statsStyle}>
          {Array.from(new Set(items.map((item) => item.ingredient_type))).map((type) => (
            <div key={type} style={{ ...statCardStyle, borderTop: `3px solid ${typeColor[type] || "var(--accent-green)"}` }}>
              <p style={{ fontSize: "1.5rem", fontWeight: 700, fontFamily: "'Playfair Display', serif" }}>
                {items.filter((item) => item.ingredient_type === type).length}
              </p>
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{type}</p>
            </div>
          ))}
        </div>

        <div className="animate-fade-up delay-3" style={tableStyle}>
          <div style={tableHeaderStyle}>
            {["Ingredient", "Quantity", "", ""].map((heading, index) => <HeaderCell key={index}>{heading}</HeaderCell>)}
          </div>
          {filtered.map((item, index) => (
            <div key={item.ingredient_type} style={{ ...tableRowStyle, borderBottom: index < filtered.length - 1 ? "1px solid var(--border)" : "none" }}>
              <div style={{ fontWeight: 500 }}>{item.ingredient_type}</div>
              <div style={{ fontWeight: 500 }}>{item.current_quantity}</div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <button onClick={() => handleQuantityChange(item, -1)} style={qtyBtn}>−</button>
                <button onClick={() => handleQuantityChange(item, 1)} style={qtyBtn}>+</button>
              </div>
              <button onClick={() => handleDelete(item.ingredient_type)} style={removeStyle}>Remove</button>
            </div>
          ))}
          {filtered.length === 0 && <div style={{ textAlign: "center", padding: "3rem", color: "var(--text-muted)" }}>No ingredients found</div>}
        </div>
      </main>
    </div>
  );
}

function HeaderCell({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{children}</div>;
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
const filterButtonStyle: React.CSSProperties = {
  padding: "0.5rem 0.9rem",
  borderRadius: "8px",
  border: "1.5px solid",
  fontSize: "0.82rem",
  fontWeight: 500,
  cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif",
};
const statsStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
  gap: "1rem",
  marginBottom: "2rem",
};
const statCardStyle: React.CSSProperties = {
  background: "var(--bg-card)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius)",
  padding: "1rem",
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
