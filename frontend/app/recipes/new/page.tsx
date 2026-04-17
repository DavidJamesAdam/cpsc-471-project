"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "../../components/Nav";
import { authCheck } from "../../../utils/authCheck";
import {
  apiFetch,
  BackendIngredient,
  RecipeIngredient,
} from "../../../utils/api";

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
const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const CUISINES = [
  "Italian",
  "Asian",
  "Mexican",
  "American",
  "French",
  "Indian",
  "Mediterranean",
  "Baking",
  "Other",
];

export default function NewRecipePage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [form, setForm] = useState({
    name: "",
    cuisine_type: "",
    difficulty_level: "Easy",
    servings: 2,
    instructions: "",
  });
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [ingredientOptions, setIngredientOptions] = useState<
    BackendIngredient[]
  >([]);
  const [newIng, setNewIng] = useState({
    ingredient_type: "",
    quantity_required: 1,
    unit: "g",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        await authCheck();
        const rows = await apiFetch<BackendIngredient[]>("ingredients/");
        setIngredientOptions(rows);
        setAuthorized(true);
      } catch (authError) {
        console.log(authError);
        router.push("/");
      }
    })();
  }, [router]);

  if (!authorized) {
    return null;
  }

  const addIngredient = () => {
    if (!newIng.ingredient_type.trim()) return;
    setIngredients((current) => [
      ...current,
      { ...newIng, ingredient_type: newIng.ingredient_type.trim() },
    ]);
    setNewIng({ ingredient_type: "", quantity_required: 1, unit: "g" });
  };

  const removeIngredient = (index: number) => {
    setIngredients((current) =>
      current.filter((_, itemIndex) => itemIndex !== index),
    );
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      setError("Recipe name is required.");
      return;
    }
    if (!form.cuisine_type) {
      setError("Please select a cuisine type.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await apiFetch("recipes/", {
        method: "POST",
        json: {
          name_of_recipe: form.name.trim(),
          cuisine_type: form.cuisine_type,
          difficulty_level: form.difficulty_level,
          servings: form.servings,
          instructions: form.instructions,
          ingredients,
        },
      });
      router.push("/recipes");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save recipe.",
      );
    } finally {
      setSaving(false);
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
        <div className="animate-fade-up" style={{ marginBottom: "2rem" }}>
          <button onClick={() => router.back()} style={backButtonStyle}>
            ← Back
          </button>
          <h1 style={{ fontSize: "2.2rem", fontWeight: 700 }}>New Recipe</h1>
          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.9rem",
              marginTop: "0.25rem",
            }}
          >
            Fill in the details to add a recipe to your collection
          </p>
        </div>

        <div
          style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}
        >
          <div className="animate-fade-up delay-1" style={cardStyle}>
            <h2 style={sectionTitle}>Basic Info</h2>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "1rem",
              }}
            >
              <div style={{ gridColumn: "1 / -1" }}>
                <Label>Recipe Name</Label>
                <input
                  placeholder="e.g. Chicken Tikka Masala"
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  style={inputStyle}
                />
              </div>
              <div>
                <Label>Cuisine Type</Label>
                <select
                  value={form.cuisine_type}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      cuisine_type: event.target.value,
                    }))
                  }
                  style={selectStyle}
                >
                  <option value="">Select cuisine...</option>
                  {CUISINES.map((cuisine) => (
                    <option key={cuisine} value={cuisine}>
                      {cuisine}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Difficulty</Label>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  {DIFFICULTIES.map((difficulty) => (
                    <button
                      key={difficulty}
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          difficulty_level: difficulty,
                        }))
                      }
                      style={{
                        ...difficultyButtonStyle,
                        borderColor:
                          form.difficulty_level === difficulty
                            ? diffColor[difficulty]
                            : "var(--border)",
                        background:
                          form.difficulty_level === difficulty
                            ? diffColor[difficulty] + "18"
                            : "var(--bg-card)",
                        color:
                          form.difficulty_level === difficulty
                            ? diffColor[difficulty]
                            : "var(--text-secondary)",
                      }}
                    >
                      {difficulty}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label>Servings</Label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={form.servings}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      servings: Number(event.target.value),
                    }))
                  }
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          <div className="animate-fade-up delay-2" style={cardStyle}>
            <h2 style={sectionTitle}>Instructions</h2>
            <textarea
              placeholder="Describe the steps to make this recipe..."
              value={form.instructions}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  instructions: event.target.value,
                }))
              }
              rows={6}
              style={{ ...inputStyle, resize: "vertical", lineHeight: 1.7 }}
            />
          </div>

          <div className="animate-fade-up delay-3" style={cardStyle}>
            <h2 style={sectionTitle}>Ingredients</h2>
            <div
              style={{
                display: "flex",
                gap: "0.75rem",
                marginBottom: "1rem",
                flexWrap: "wrap",
              }}
            >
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
                placeholder="Qty"
                value={newIng.quantity_required}
                onChange={(event) =>
                  setNewIng((current) => ({
                    ...current,
                    quantity_required: Number(event.target.value),
                  }))
                }
                style={{ ...inputStyle, flex: "1 1 80px" }}
              />
              <select
                value={newIng.unit}
                onChange={(event) =>
                  setNewIng((current) => ({
                    ...current,
                    unit: event.target.value,
                  }))
                }
                style={{ ...selectStyle, flex: "1 1 80px" }}
              >
                {UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
              <button onClick={addIngredient} style={btnPrimary}>
                + Add
              </button>
            </div>

            {ingredients.length > 0 ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.5rem",
                }}
              >
                {ingredients.map((ingredient, index) => (
                  <div
                    key={`${ingredient.ingredient_type}-${index}`}
                    style={ingredientRowStyle}
                  >
                    <span style={{ fontWeight: 500 }}>
                      {ingredient.ingredient_type}
                    </span>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "1rem",
                      }}
                    >
                      <span
                        style={{
                          color: "var(--text-muted)",
                          fontSize: "0.875rem",
                        }}
                      >
                        {ingredient.quantity_required} {ingredient.unit}
                      </span>
                      <button
                        onClick={() => removeIngredient(index)}
                        style={removeButtonStyle}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div
                style={{
                  textAlign: "center",
                  padding: "2rem",
                  color: "var(--text-muted)",
                  fontSize: "0.875rem",
                }}
              >
                No ingredients added yet
              </div>
            )}
          </div>

          {error && <div style={errorStyle}>{error}</div>}

          <div
            className="animate-fade-up delay-4"
            style={{
              display: "flex",
              gap: "0.75rem",
              justifyContent: "flex-end",
            }}
          >
            <button onClick={() => router.back()} style={btnSecondary}>
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              style={{
                ...btnPrimary,
                padding: "0.8rem 2rem",
                background: saving
                  ? "var(--text-muted)"
                  : "var(--accent-green)",
              }}
            >
              {saving ? "Saving..." : "Save Recipe"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

const diffColor: Record<string, string> = {
  Easy: "var(--accent-green)",
  Medium: "var(--accent-amber)",
  Hard: "var(--accent-red)",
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
  padding: "0.65rem 1.25rem",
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
  padding: "0.8rem 1.5rem",
  borderRadius: "10px",
  border: "1.5px solid var(--border)",
  background: "var(--bg-card)",
  color: "var(--text-secondary)",
  fontSize: "0.9rem",
  fontWeight: 500,
  cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif",
};
const difficultyButtonStyle: React.CSSProperties = {
  flex: 1,
  padding: "0.65rem",
  borderRadius: "8px",
  border: "1.5px solid",
  fontSize: "0.85rem",
  fontWeight: 600,
  cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif",
};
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
const ingredientRowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "0.75rem 1rem",
  background: "var(--bg-secondary)",
  borderRadius: "8px",
  borderLeft: "3px solid var(--accent-green)",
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
const errorStyle: React.CSSProperties = {
  background: "#fef2f0",
  border: "1px solid #f4c4bc",
  borderRadius: "10px",
  padding: "0.85rem 1rem",
  color: "var(--accent-red)",
  fontSize: "0.875rem",
};
function Label({ children }: { children: React.ReactNode }) {
  return (
    <label
      style={{
        fontSize: "0.8rem",
        fontWeight: 600,
        color: "var(--text-secondary)",
        display: "block",
        marginBottom: "0.4rem",
        textTransform: "uppercase",
        letterSpacing: "0.05em",
      }}
    >
      {children}
    </label>
  );
}
