"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Nav from "../../../components/Nav";
import { authCheck } from "../../../../utils/authCheck";
import {
  apiFetch,
  BackendIngredient,
  BackendRecipe,
  RecipeIngredient,
} from "../../../../utils/api";

const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const CUISINES = ["Italian", "Asian", "Mexican", "American", "French", "Indian", "Mediterranean", "Baking", "Other"];
const UNITS = ["g", "kg", "ml", "L", "tsp", "tbsp", "cup", "oz", "lb", "whole", "cloves", "cans", "slices"];

export default function EditRecipePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [originalName, setOriginalName] = useState("");
  const [form, setForm] = useState({
    name_of_recipe: "",
    cuisine_type: "",
    difficulty_level: "Easy",
    servings: 1,
    instructions: "",
  });
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [ingredientOptions, setIngredientOptions] = useState<BackendIngredient[]>([]);
  const [newIng, setNewIng] = useState<RecipeIngredient>({
    ingredient_type: "",
    quantity_required: 1,
    unit: "g",
  });

  const loadIngredients = async (recipeName: string) => {
    const query = new URLSearchParams({ recipe_name: recipeName });
    const rows = await apiFetch<RecipeIngredient[]>(`recipes/ingredients/?${query}`).catch(() => []);
    setIngredients(rows);
  };

  useEffect(() => {
    (async () => {
      try {
        await authCheck();
        const [recipe, ingredientRows] = await Promise.all([
          apiFetch<BackendRecipe>(`recipes/${params.id}`),
          apiFetch<BackendIngredient[]>("ingredients/"),
        ]);
        setIngredientOptions(ingredientRows);
        setOriginalName(recipe.name_of_recipe);
        setForm({
          name_of_recipe: recipe.name_of_recipe,
          cuisine_type: recipe.cuisine_type || "",
          difficulty_level: recipe.difficulty_level || "Easy",
          servings: recipe.servings || 1,
          instructions: recipe.instructions || "",
        });
        await loadIngredients(recipe.name_of_recipe);
        setLoaded(true);
      } catch (error) {
        console.log(error);
        if (error instanceof Error && error.message.includes("authenticated")) {
          router.push("/");
        } else {
          setMessage("Could not load recipe.");
          setLoaded(true);
        }
      }
    })();
  }, [params.id, router]);

  if (!loaded) {
    return null;
  }

  const handleSave = async () => {
    if (!form.name_of_recipe.trim()) {
      setMessage("Recipe name is required.");
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      const updatePayload: Partial<typeof form> = {
        cuisine_type: form.cuisine_type,
        difficulty_level: form.difficulty_level,
        servings: form.servings,
        instructions: form.instructions,
      };

      if (form.name_of_recipe.trim() !== originalName) {
        updatePayload.name_of_recipe = form.name_of_recipe.trim();
      }

      await apiFetch(`recipes/${params.id}`, {
        method: "PUT",
        json: updatePayload,
      });
      router.push(`/recipes/${params.id}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save recipe.");
    } finally {
      setSaving(false);
    }
  };

  const addIngredient = async () => {
    if (!newIng.ingredient_type.trim()) {
      setMessage("Ingredient name is required.");
      return;
    }
    setMessage("");
    try {
      await apiFetch(`recipes/${params.id}/ingredients`, {
        method: "POST",
        json: {
          ingredient_type: newIng.ingredient_type.trim(),
          quantity_required: newIng.quantity_required,
          unit: newIng.unit,
        },
      });
      setNewIng({ ingredient_type: "", quantity_required: 1, unit: "g" });
      await loadIngredients(form.name_of_recipe);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not add ingredient.");
    }
  };

  const removeIngredient = async (ingredientType: string) => {
    setMessage("");
    try {
      await apiFetch(`recipes/${params.id}/ingredients/${encodeURIComponent(ingredientType)}`, {
        method: "DELETE",
      });
      setIngredients((current) =>
        current.filter((ingredient) => ingredient.ingredient_type !== ingredientType),
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove ingredient.");
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <Nav />
      <main style={{ maxWidth: "850px", margin: "0 auto", padding: "80px 2rem 3rem" }}>
        <button onClick={() => router.back()} style={backButtonStyle}>← Back</button>
        <div style={{ marginBottom: "2rem" }}>
          <h1 style={{ fontSize: "2.2rem", fontWeight: 700 }}>Edit Recipe</h1>
          {message && <p style={{ color: "var(--accent-red)", marginTop: "0.5rem" }}>{message}</p>}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <section style={cardStyle}>
            <h2 style={sectionTitle}>Basic Info</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
              <div style={{ gridColumn: "1 / -1" }}>
                <Label>Recipe Name</Label>
                <input value={form.name_of_recipe} onChange={(event) => setForm((current) => ({ ...current, name_of_recipe: event.target.value }))} style={inputStyle} />
              </div>
              <div>
                <Label>Cuisine Type</Label>
                <select value={form.cuisine_type} onChange={(event) => setForm((current) => ({ ...current, cuisine_type: event.target.value }))} style={selectStyle}>
                  <option value="">Select cuisine...</option>
                  {CUISINES.map((cuisine) => <option key={cuisine} value={cuisine}>{cuisine}</option>)}
                </select>
              </div>
              <div>
                <Label>Difficulty</Label>
                <select value={form.difficulty_level} onChange={(event) => setForm((current) => ({ ...current, difficulty_level: event.target.value }))} style={selectStyle}>
                  {DIFFICULTIES.map((difficulty) => <option key={difficulty} value={difficulty}>{difficulty}</option>)}
                </select>
              </div>
              <div>
                <Label>Servings</Label>
                <input type="number" min={1} value={form.servings} onChange={(event) => setForm((current) => ({ ...current, servings: Number(event.target.value) }))} style={inputStyle} />
              </div>
            </div>
          </section>

          <section style={cardStyle}>
            <h2 style={sectionTitle}>Ingredients</h2>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBottom: "1rem" }}>
              <input
                list="edit-recipe-ingredient-options"
                placeholder="Select or type ingredient"
                value={newIng.ingredient_type}
                onChange={(event) => setNewIng((current) => ({ ...current, ingredient_type: event.target.value }))}
                onKeyDown={(event) => event.key === "Enter" && addIngredient()}
                style={{ ...inputStyle, flex: "2 1 160px" }}
              />
              <datalist id="edit-recipe-ingredient-options">
                {ingredientOptions.map((ingredient) => (
                  <option key={ingredient.ingredient_id || ingredient.ingredient_type} value={ingredient.ingredient_type} />
                ))}
              </datalist>
              <input
                type="number"
                min={1}
                step={1}
                value={newIng.quantity_required}
                onChange={(event) => setNewIng((current) => ({ ...current, quantity_required: Number(event.target.value) }))}
                style={{ ...inputStyle, flex: "1 1 80px" }}
              />
              <select
                value={newIng.unit}
                onChange={(event) => setNewIng((current) => ({ ...current, unit: event.target.value }))}
                style={{ ...selectStyle, flex: "1 1 90px" }}
              >
                {UNITS.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
              </select>
              <button onClick={addIngredient} style={btnPrimary}>Add</button>
            </div>

            {ingredients.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {ingredients.map((ingredient) => (
                  <div key={ingredient.ingredient_type} style={ingredientRowStyle}>
                    <span>{ingredient.ingredient_type}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                      <span style={{ color: "var(--text-muted)" }}>
                        {ingredient.quantity_required} {ingredient.unit}
                      </span>
                      <button onClick={() => removeIngredient(ingredient.ingredient_type)} style={removeButtonStyle}>×</button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: "var(--text-muted)" }}>No ingredients added yet.</p>
            )}
          </section>

          <section style={cardStyle}>
            <h2 style={sectionTitle}>Instructions</h2>
            <textarea value={form.instructions} onChange={(event) => setForm((current) => ({ ...current, instructions: event.target.value }))} rows={8} style={{ ...inputStyle, resize: "vertical", lineHeight: 1.7 }} />
          </section>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <button onClick={() => router.back()} style={btnSecondary}>Cancel</button>
            <button onClick={handleSave} disabled={saving} style={{ ...btnPrimary, background: saving ? "var(--text-muted)" : "var(--accent-green)" }}>
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

const backButtonStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "var(--text-muted)",
  cursor: "pointer",
  fontSize: "0.875rem",
  marginBottom: "1rem",
  fontFamily: "'DM Sans', sans-serif",
  padding: 0,
};
const cardStyle: React.CSSProperties = {
  background: "var(--bg-card)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-lg)",
  padding: "1.5rem",
  boxShadow: "var(--shadow-sm)",
};
const sectionTitle: React.CSSProperties = {
  fontSize: "1rem",
  fontWeight: 700,
  marginBottom: "1rem",
  fontFamily: "'Playfair Display', serif",
};
const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "0.7rem 1rem",
  border: "1.5px solid var(--border)",
  borderRadius: "8px",
  background: "var(--bg-primary)",
  color: "var(--text-primary)",
  fontSize: "0.9rem",
  fontFamily: "'DM Sans', sans-serif",
  outline: "none",
};
const selectStyle: React.CSSProperties = {
  ...inputStyle,
  cursor: "pointer",
};
const btnPrimary: React.CSSProperties = {
  padding: "0.8rem 1.5rem",
  borderRadius: "8px",
  background: "var(--accent-green)",
  color: "#fff",
  border: "none",
  fontSize: "0.9rem",
  fontWeight: 600,
  cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif",
};
const btnSecondary: React.CSSProperties = {
  ...btnPrimary,
  background: "var(--bg-card)",
  color: "var(--text-secondary)",
  border: "1.5px solid var(--border)",
};
const ingredientRowStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "1rem",
  padding: "0.75rem 1rem",
  background: "var(--bg-secondary)",
  borderRadius: "8px",
};
const removeButtonStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "var(--accent-red)",
  cursor: "pointer",
  fontSize: "1rem",
  lineHeight: 1,
  padding: "0 0.25rem",
};
function Label({ children }: { children: React.ReactNode }) {
  return <label style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--text-secondary)", display: "block", marginBottom: "0.4rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{children}</label>;
}
