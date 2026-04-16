"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Nav from "../../components/Nav";
import { authCheck } from "../../../utils/authCheck";
import {
  apiFetch,
  BackendRecipe,
  RecipeIngredient,
  recipeTitle,
} from "../../../utils/api";

type MissingIngredient = {
  ingredient_id: string;
  ingredient_type: string;
  qty_missing: number;
};

export default function RecipeDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [recipe, setRecipe] = useState<BackendRecipe | null>(null);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [missing, setMissing] = useState<MissingIngredient[]>([]);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState("");
  const [busyAction, setBusyAction] = useState<"groceries" | "cook" | null>(null);

  const loadRecipe = async () => {
    const row = await apiFetch<BackendRecipe>(`recipes/${params.id}`);
    setRecipe(row);

    const query = new URLSearchParams({ recipe_name: row.name_of_recipe });
    const [ingredientRows, missingRows] = await Promise.all([
      apiFetch<RecipeIngredient[]>(`recipes/ingredients/?${query}`).catch(() => []),
      apiFetch<MissingIngredient[]>(`grocery-list/items/${params.id}`).catch(() => []),
    ]);

    setIngredients(ingredientRows);
    setMissing(missingRows);
  };

  useEffect(() => {
    (async () => {
      try {
        await Promise.all([authCheck(), loadRecipe()]);
      } catch (error) {
        console.log(error);
        if (error instanceof Error && error.message.includes("authenticated")) {
          router.push("/");
        } else {
          setMessage("Could not load recipe.");
        }
      }
    })();
    // loadRecipe depends on params.id but is intentionally scoped to this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, router]);

  if (!recipe && !message) {
    return null;
  }

  const addMissingToGroceries = async () => {
    setMessage("");
    setSuccess("");
    setBusyAction("groceries");
    try {
      const added = await apiFetch<unknown[]>(`grocery-list/items/${params.id}`, {
        method: "POST",
      });
      await loadRecipe();
      setSuccess(
        added.length > 0
          ? `Added ${added.length} missing item${added.length === 1 ? "" : "s"} to your grocery list.`
          : "Everything missing was already on your grocery list.",
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update grocery list.");
    } finally {
      setBusyAction(null);
    }
  };

  const cookRecipe = async () => {
    setMessage("");
    setSuccess("");
    setBusyAction("cook");
    try {
      await apiFetch(`home_inventory/use_recipe/${params.id}`, {
        method: "POST",
      });
      await loadRecipe();
      setSuccess("Recipe cooked. Inventory quantities were updated.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "You are missing ingredients for this recipe.",
      );
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <Nav />
      <main style={{ maxWidth: "900px", margin: "0 auto", padding: "80px 2rem 3rem" }}>
        <button onClick={() => router.back()} style={backButtonStyle}>← Back</button>
        {message && <p style={errorStyle}>{message}</p>}
        {success && <p style={successStyle}>{success}</p>}
        {recipe && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <section className="animate-fade-up" style={cardStyle}>
              <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: "0.25rem" }}>
                {recipe.cuisine_type || "Other"} · {recipe.servings || 1} servings · {recipe.difficulty_level || "Easy"}
              </p>
              <h1 style={{ fontSize: "2.2rem", fontWeight: 700, marginBottom: "1.25rem" }}>
                {recipeTitle(recipe)}
              </h1>
              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                <button
                  onClick={addMissingToGroceries}
                  disabled={busyAction !== null}
                  style={primaryButtonStyle}
                >
                  {busyAction === "groceries" ? "Adding..." : "Add Missing Ingredients"}
                </button>
                <button
                  onClick={cookRecipe}
                  disabled={busyAction !== null}
                  style={secondaryButtonStyle}
                >
                  {busyAction === "cook" ? "Cooking..." : "Cook Recipe"}
                </button>
                <button
                  onClick={() => router.push(`/recipes/${recipe.recipe_id}/edit`)}
                  style={secondaryButtonStyle}
                >
                  Edit Recipe
                </button>
              </div>
            </section>

            <section className="animate-fade-up delay-1" style={cardStyle}>
              <div style={sectionHeaderStyle}>
                <h2 style={sectionTitle}>Missing From Inventory</h2>
                <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
                  {missing.length} item{missing.length === 1 ? "" : "s"}
                </span>
              </div>
              {missing.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {missing.map((ingredient) => (
                    <div key={ingredient.ingredient_id} style={ingredientRowStyle}>
                      <span>{ingredient.ingredient_type}</span>
                      <span style={{ color: "var(--accent-red)", fontWeight: 600 }}>
                        need {ingredient.qty_missing}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: "var(--text-muted)" }}>
                  Your inventory has enough for this recipe.
                </p>
              )}
            </section>

            <section className="animate-fade-up delay-2" style={cardStyle}>
              <h2 style={sectionTitle}>Ingredients</h2>
              {ingredients.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {ingredients.map((ingredient) => (
                    <div key={ingredient.ingredient_type} style={ingredientRowStyle}>
                      <span>{ingredient.ingredient_type}</span>
                      <span style={{ color: "var(--text-muted)" }}>
                        {ingredient.quantity_required} {ingredient.unit}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: "var(--text-muted)" }}>No ingredients returned for this recipe.</p>
              )}
            </section>

            <section className="animate-fade-up delay-3" style={cardStyle}>
              <h2 style={sectionTitle}>Instructions</h2>
              <p style={{ color: "var(--text-secondary)", whiteSpace: "pre-wrap" }}>
                {recipe.instructions || "No instructions added yet."}
              </p>
            </section>
          </div>
        )}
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
const sectionHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  gap: "1rem",
  alignItems: "center",
  marginBottom: "1rem",
};
const sectionTitle: React.CSSProperties = {
  fontSize: "1rem",
  fontWeight: 700,
  fontFamily: "'Playfair Display', serif",
};
const ingredientRowStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  gap: "1rem",
  padding: "0.75rem 1rem",
  background: "var(--bg-secondary)",
  borderRadius: "8px",
};
const primaryButtonStyle: React.CSSProperties = {
  padding: "0.8rem 1.25rem",
  borderRadius: "8px",
  background: "var(--accent-green)",
  color: "#fff",
  border: "none",
  fontSize: "0.9rem",
  fontWeight: 600,
  cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif",
};
const secondaryButtonStyle: React.CSSProperties = {
  ...primaryButtonStyle,
  background: "var(--bg-card)",
  color: "var(--text-secondary)",
  border: "1.5px solid var(--border)",
};
const errorStyle: React.CSSProperties = {
  background: "#fef2f0",
  border: "1px solid #f4c4bc",
  borderRadius: "10px",
  padding: "0.85rem 1rem",
  color: "var(--accent-red)",
  fontSize: "0.875rem",
  marginBottom: "1rem",
};
const successStyle: React.CSSProperties = {
  background: "#edf7ed",
  border: "1px solid #b7d8b5",
  borderRadius: "10px",
  padding: "0.85rem 1rem",
  color: "var(--accent-green)",
  fontSize: "0.875rem",
  marginBottom: "1rem",
};
