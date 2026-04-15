"use client";
import { useState, useEffect } from "react";
import Nav from "../../components/Nav";
import { useRouter } from "next/navigation";
import { authCheck } from "../../../utils/authCheck";

type Ingredient = { ingredient_id: number; name: string; quantity_required: number; unit: string; };

const UNITS = ["g", "kg", "ml", "L", "tsp", "tbsp", "cup", "oz", "lb", "whole", "cloves", "cans", "slices"];
const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const CUISINES = ["Italian", "Asian", "Mexican", "American", "French", "Indian", "Mediterranean", "Baking", "Other"];

export default function NewRecipePage() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const router = useRouter();
  const [form, setForm] = useState({
    name: "", cuisine_type: "", difficulty_level: "Easy",
    servings: 2, instructions: "",
  });
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [newIng, setNewIng] = useState({ name: "", quantity_required: 1, unit: "g" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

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

  const addIngredient = () => {
    if (!newIng.name.trim()) return;
    setIngredients(prev => [...prev, { ...newIng, ingredient_id: Date.now() }]);
    setNewIng({ name: "", quantity_required: 1, unit: "g" });
  };

  const removeIngredient = (id: number) => setIngredients(prev => prev.filter(i => i.ingredient_id !== id));

  const handleSave = async () => {
    if (!form.name.trim()) { setError("Recipe name is required."); return; }
    if (!form.cuisine_type) { setError("Please select a cuisine type."); return; }
    setError("");
    setSaving(true);
    try {
      const res = await fetch("http://localhost:8000/recipes", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, ingredients }),
      });
      if (!res.ok) throw new Error();
      router.push("/recipes");
    } catch {
      // Navigate anyway while backend is in progress
      router.push("/recipes");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <Nav />
      <main style={{ maxWidth: "800px", margin: "0 auto", padding: "80px 2rem 3rem" }}>

        <div className="animate-fade-up" style={{ marginBottom: "2rem" }}>
          <button onClick={() => router.back()} style={{
            background: "none", border: "none", color: "var(--text-muted)",
            cursor: "pointer", fontSize: "0.875rem", marginBottom: "1rem",
            display: "flex", alignItems: "center", gap: "0.4rem",
            fontFamily: "'DM Sans', sans-serif", padding: 0,
          }}>← Back</button>
          <h1 style={{ fontSize: "2.2rem", fontWeight: 700 }}>New Recipe</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "0.25rem" }}>Fill in the details to add a recipe to your collection</p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>

          {/* Basic info card */}
          <div className="animate-fade-up delay-1" style={cardStyle}>
            <h2 style={sectionTitle}>Basic Info</h2>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div style={{ gridColumn: "1 / -1" }}>
                <Label>Recipe Name</Label>
                <input placeholder="e.g. Chicken Tikka Masala" value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  style={inputStyle}
                  onFocus={e => e.target.style.borderColor = "var(--accent-green)"}
                  onBlur={e => e.target.style.borderColor = "var(--border)"}
                />
              </div>
              <div>
                <Label>Cuisine Type</Label>
                <select value={form.cuisine_type}
                  onChange={e => setForm(f => ({ ...f, cuisine_type: e.target.value }))}
                  style={selectStyle}
                >
                  <option value="">Select cuisine…</option>
                  {CUISINES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <Label>Difficulty</Label>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  {DIFFICULTIES.map(d => (
                    <button key={d} onClick={() => setForm(f => ({ ...f, difficulty_level: d }))} style={{
                      flex: 1, padding: "0.65rem", borderRadius: "8px", border: "1.5px solid",
                      borderColor: form.difficulty_level === d ? diffColor[d] : "var(--border)",
                      background: form.difficulty_level === d ? diffColor[d] + "18" : "var(--bg-card)",
                      color: form.difficulty_level === d ? diffColor[d] : "var(--text-secondary)",
                      fontSize: "0.85rem", fontWeight: 600, cursor: "pointer",
                      fontFamily: "'DM Sans', sans-serif", transition: "all 0.15s",
                    }}>{d}</button>
                  ))}
                </div>
              </div>
              <div>
                <Label>Servings</Label>
                <input type="number" min={1} max={100} value={form.servings}
                  onChange={e => setForm(f => ({ ...f, servings: Number(e.target.value) }))}
                  style={inputStyle}
                  onFocus={e => e.target.style.borderColor = "var(--accent-green)"}
                  onBlur={e => e.target.style.borderColor = "var(--border)"}
                />
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="animate-fade-up delay-2" style={cardStyle}>
            <h2 style={sectionTitle}>Instructions</h2>
            <textarea
              placeholder="Describe the steps to make this recipe…"
              value={form.instructions}
              onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))}
              rows={6}
              style={{ ...inputStyle, resize: "vertical", lineHeight: 1.7 }}
              onFocus={e => e.target.style.borderColor = "var(--accent-green)"}
              onBlur={e => e.target.style.borderColor = "var(--border)"}
            />
          </div>

          {/* Ingredients */}
          <div className="animate-fade-up delay-3" style={cardStyle}>
            <h2 style={sectionTitle}>Ingredients</h2>

            {/* Add ingredient row */}
            <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1rem", flexWrap: "wrap" }}>
              <input
                placeholder="Ingredient name"
                value={newIng.name}
                onChange={e => setNewIng(n => ({ ...n, name: e.target.value }))}
                style={{ ...inputStyle, flex: "2 1 160px" }}
                onKeyDown={e => e.key === "Enter" && addIngredient()}
                onFocus={e => e.target.style.borderColor = "var(--accent-green)"}
                onBlur={e => e.target.style.borderColor = "var(--border)"}
              />
              <input
                type="number" min={0.1} step={0.1}
                placeholder="Qty"
                value={newIng.quantity_required}
                onChange={e => setNewIng(n => ({ ...n, quantity_required: Number(e.target.value) }))}
                style={{ ...inputStyle, flex: "1 1 80px" }}
                onFocus={e => e.target.style.borderColor = "var(--accent-green)"}
                onBlur={e => e.target.style.borderColor = "var(--border)"}
              />
              <select value={newIng.unit}
                onChange={e => setNewIng(n => ({ ...n, unit: e.target.value }))}
                style={{ ...selectStyle, flex: "1 1 80px" }}
              >
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
              <button onClick={addIngredient} style={{
                padding: "0.65rem 1.25rem", borderRadius: "8px",
                background: "var(--accent-green)", color: "#fff",
                border: "none", fontSize: "0.875rem", fontWeight: 600,
                cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
                whiteSpace: "nowrap", transition: "background 0.15s",
              }}
                onMouseEnter={e => (e.currentTarget.style.background = "var(--accent-green-light)")}
                onMouseLeave={e => (e.currentTarget.style.background = "var(--accent-green)")}
              >+ Add</button>
            </div>

            {/* Ingredient list */}
            {ingredients.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {ingredients.map(ing => (
                  <div key={ing.ingredient_id} style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "0.75rem 1rem", background: "var(--bg-secondary)",
                    borderRadius: "8px", borderLeft: "3px solid var(--accent-green)",
                  }}>
                    <span style={{ fontWeight: 500 }}>{ing.name}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                      <span style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>{ing.quantity_required} {ing.unit}</span>
                      <button onClick={() => removeIngredient(ing.ingredient_id)} style={{
                        background: "none", border: "none", color: "var(--accent-red)",
                        cursor: "pointer", fontSize: "1rem", lineHeight: 1, padding: "0 0.25rem",
                      }}>✕</button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)", fontSize: "0.875rem" }}>
                No ingredients added yet
              </div>
            )}
          </div>

          {/* Error + Save */}
          {error && (
            <div style={{ background: "#fef2f0", border: "1px solid #f4c4bc", borderRadius: "10px", padding: "0.85rem 1rem", color: "var(--accent-red)", fontSize: "0.875rem" }}>
              {error}
            </div>
          )}

          <div className="animate-fade-up delay-4" style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
            <button onClick={() => router.back()} style={{
              padding: "0.8rem 1.5rem", borderRadius: "10px",
              border: "1.5px solid var(--border)", background: "var(--bg-card)",
              color: "var(--text-secondary)", fontSize: "0.9rem", fontWeight: 500,
              cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
            }}>Cancel</button>
            <button onClick={handleSave} disabled={saving} style={{
              padding: "0.8rem 2rem", borderRadius: "10px",
              background: saving ? "var(--text-muted)" : "var(--accent-green)",
              color: "#fff", border: "none", fontSize: "0.9rem", fontWeight: 600,
              cursor: saving ? "not-allowed" : "pointer", fontFamily: "'DM Sans', sans-serif",
              transition: "background 0.15s",
            }}
              onMouseEnter={e => !saving && ((e.target as HTMLButtonElement).style.background = "var(--accent-green-light)")}
              onMouseLeave={e => !saving && ((e.target as HTMLButtonElement).style.background = "var(--accent-green)")}
            >{saving ? "Saving…" : "Save Recipe"}</button>
          </div>
        </div>
      </main>
    </div>
  );
}

const diffColor: Record<string, string> = {
  Easy: "var(--accent-green)", Medium: "var(--accent-amber)", Hard: "var(--accent-red)",
};
const cardStyle: React.CSSProperties = {
  background: "var(--bg-card)", border: "1px solid var(--border)",
  borderRadius: "var(--radius-lg)", padding: "1.5rem", boxShadow: "var(--shadow-sm)",
};
const sectionTitle: React.CSSProperties = {
  fontSize: "1rem", fontWeight: 700, marginBottom: "1rem", fontFamily: "'Playfair Display', serif",
};
const inputStyle: React.CSSProperties = {
  width: "100%", padding: "0.7rem 1rem",
  border: "1.5px solid var(--border)", borderRadius: "8px",
  background: "var(--bg-primary)", color: "var(--text-primary)",
  fontSize: "0.9rem", fontFamily: "'DM Sans', sans-serif",
  outline: "none", transition: "border-color 0.15s",
};
const selectStyle: React.CSSProperties = {
  width: "100%", padding: "0.7rem 1rem",
  border: "1.5px solid var(--border)", borderRadius: "8px",
  background: "var(--bg-primary)", color: "var(--text-primary)",
  fontSize: "0.9rem", fontFamily: "'DM Sans', sans-serif",
  outline: "none", cursor: "pointer",
};
function Label({ children }: { children: React.ReactNode }) {
  return <label style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--text-secondary)", display: "block", marginBottom: "0.4rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{children}</label>;
}