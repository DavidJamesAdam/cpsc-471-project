"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "../components/Nav";
import { authCheck } from "../../utils/authCheck";
import { UserData } from "../types/Types";
import {
  apiFetch,
  BackendIngredient,
  BackendRecipe,
  BackendStandardUser,
  RecipeIngredient,
  recipeTitle,
} from "../../utils/api";

const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const CUISINES = ["Italian", "Asian", "Mexican", "American", "French", "Indian", "Mediterranean", "Baking", "Other"];
const UNITS = ["g", "kg", "ml", "L", "tsp", "tbsp", "cup", "oz", "lb", "whole", "cloves", "cans", "slices"];

export default function AdminPage() {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState("");
  const [users, setUsers] = useState<BackendStandardUser[]>([]);
  const [ingredients, setIngredients] = useState<BackendIngredient[]>([]);
  const [recipes, setRecipes] = useState<BackendRecipe[]>([]);
  const [selectedRecipeId, setSelectedRecipeId] = useState("");
  const [recipeIngredients, setRecipeIngredients] = useState<RecipeIngredient[]>([]);
  const [userDeleteEmail, setUserDeleteEmail] = useState("");
  const [ingredientCreate, setIngredientCreate] = useState("");
  const [ingredientRename, setIngredientRename] = useState({ current: "", next: "" });
  const [ingredientDelete, setIngredientDelete] = useState("");
  const [recipeForm, setRecipeForm] = useState({
    name_of_recipe: "",
    cuisine_type: "",
    difficulty_level: "Easy",
    servings: 1,
    instructions: "",
  });
  const [recipeIngredientForm, setRecipeIngredientForm] = useState({
    ingredient_type: "",
    quantity_required: 1,
    unit: "g",
  });

  const showError = (error: unknown, fallback: string) => {
    setSuccess("");
    setMessage(error instanceof Error ? error.message : fallback);
  };

  const showSuccess = (text: string) => {
    setMessage("");
    setSuccess(text);
  };

  const loadAdminData = async () => {
    const [userRows, ingredientRows, recipeRows] = await Promise.all([
      apiFetch<BackendStandardUser[]>("users/"),
      apiFetch<BackendIngredient[]>("ingredients/"),
      apiFetch<BackendRecipe[]>("recipes/"),
    ]);
    setUsers(userRows);
    setIngredients(ingredientRows);
    setRecipes(recipeRows);
  };

  useEffect(() => {
    (async () => {
      try {
        await authCheck();

        const res = await fetch("http://localhost:8000/users/me", {
          credentials: "include",
        });
        const userData: UserData = await res.json();
        if (userData.permissions !== "all") {
          router.push("/dashboard");
          return;
        }

        await loadAdminData();
        setLoaded(true);
      } catch (error) {
        console.log(error);
        if (error instanceof Error && error.message.includes("authenticated")) {
          router.push("/");
        } else {
          showError(error, "Could not load admin data.");
          setLoaded(true);
        }
      }
    })();
  }, [router]);

  if (!loaded) {
    return null;
  }

  const selectedRecipe = recipes.find((recipe) => recipe.recipe_id === selectedRecipeId);

  const selectRecipe = async (recipeId: string) => {
    setSelectedRecipeId(recipeId);
    const recipe = recipes.find((item) => item.recipe_id === recipeId);
    if (!recipe) return;
    setRecipeForm({
      name_of_recipe: recipe.name_of_recipe,
      cuisine_type: recipe.cuisine_type || "",
      difficulty_level: recipe.difficulty_level || "Easy",
      servings: recipe.servings || 1,
      instructions: recipe.instructions || "",
    });
    const query = new URLSearchParams({ recipe_name: recipe.name_of_recipe });
    const rows = await apiFetch<RecipeIngredient[]>(`recipes/ingredients/?${query}`).catch(() => []);
    setRecipeIngredients(rows);
  };

  const deleteUser = async () => {
    if (!userDeleteEmail.trim()) return;
    try {
      await apiFetch("users/", {
        method: "DELETE",
        json: { email: userDeleteEmail.trim() },
      });
      setUserDeleteEmail("");
      await loadAdminData();
      showSuccess("User deleted.");
    } catch (error) {
      showError(error, "Could not delete user.");
    }
  };

  const createIngredient = async () => {
    if (!ingredientCreate.trim()) return;
    try {
      await apiFetch("ingredients/", {
        method: "POST",
        json: { ingredient_type: ingredientCreate.trim() },
      });
      setIngredientCreate("");
      await loadAdminData();
      showSuccess("Ingredient created.");
    } catch (error) {
      showError(error, "Could not create ingredient.");
    }
  };

  const renameIngredient = async () => {
    if (!ingredientRename.current.trim() || !ingredientRename.next.trim()) return;
    try {
      await apiFetch(`ingredients/${encodeURIComponent(ingredientRename.current.trim())}`, {
        method: "PUT",
        json: { ingredient_type: ingredientRename.next.trim() },
      });
      setIngredientRename({ current: "", next: "" });
      await loadAdminData();
      showSuccess("Ingredient renamed.");
    } catch (error) {
      showError(error, "Could not rename ingredient.");
    }
  };

  const deleteIngredient = async () => {
    if (!ingredientDelete.trim()) return;
    try {
      await apiFetch("ingredients/", {
        method: "DELETE",
        json: { ingredient_type: ingredientDelete.trim() },
      });
      setIngredientDelete("");
      await loadAdminData();
      showSuccess("Ingredient deleted.");
    } catch (error) {
      showError(error, "Could not delete ingredient.");
    }
  };

  const updateSelectedRecipe = async () => {
    if (!selectedRecipeId || !recipeForm.name_of_recipe.trim()) return;
    try {
      await apiFetch(`recipes/admin/${selectedRecipeId}`, {
        method: "PUT",
        json: {
          ...recipeForm,
          name_of_recipe: recipeForm.name_of_recipe.trim(),
        },
      });
      await loadAdminData();
      showSuccess("Recipe updated.");
    } catch (error) {
      showError(error, "Could not update recipe.");
    }
  };

  const deleteSelectedRecipe = async () => {
    if (!selectedRecipeId) return;
    try {
      await apiFetch(`recipes/admin/${selectedRecipeId}`, {
        method: "DELETE",
      });
      setSelectedRecipeId("");
      setRecipeIngredients([]);
      await loadAdminData();
      showSuccess("Recipe deleted.");
    } catch (error) {
      showError(error, "Could not delete recipe.");
    }
  };

  const addRecipeIngredient = async () => {
    if (!selectedRecipeId || !recipeIngredientForm.ingredient_type.trim()) return;
    try {
      await apiFetch(`recipes/admin/${selectedRecipeId}/ingredients`, {
        method: "POST",
        json: {
          ingredient_type: recipeIngredientForm.ingredient_type.trim(),
          quantity_required: recipeIngredientForm.quantity_required,
          unit: recipeIngredientForm.unit,
        },
      });
      setRecipeIngredientForm({ ingredient_type: "", quantity_required: 1, unit: "g" });
      await selectRecipe(selectedRecipeId);
      showSuccess("Ingredient added to recipe.");
    } catch (error) {
      showError(error, "Could not add recipe ingredient.");
    }
  };

  const removeRecipeIngredient = async (ingredientType: string) => {
    if (!selectedRecipeId) return;
    try {
      await apiFetch(`recipes/admin/${selectedRecipeId}/ingredients/${encodeURIComponent(ingredientType)}`, {
        method: "DELETE",
      });
      setRecipeIngredients((current) =>
        current.filter((ingredient) => ingredient.ingredient_type !== ingredientType),
      );
      showSuccess("Ingredient removed from recipe.");
    } catch (error) {
      showError(error, "Could not remove recipe ingredient.");
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <Nav />
      <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "80px 2rem 3rem" }}>
        <div className="animate-fade-up" style={{ marginBottom: "2rem" }}>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: "0.25rem" }}>
            Management
          </p>
          <h1 style={{ fontSize: "2.2rem", fontWeight: 700 }}>Admin</h1>
          <p style={{ color: "var(--text-muted)", marginTop: "0.5rem" }}>
            Only admins can manage users, ingredients, and recipes across the system.
          </p>
        </div>

        {message && <p style={errorStyle}>{message}</p>}
        {success && <p style={successStyle}>{success}</p>}

        <div className="animate-fade-up delay-1" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1.5rem" }}>
          <section style={cardStyle}>
            <div style={sectionHeaderStyle}>
              <h2 style={sectionTitle}>Users</h2>
              <span style={countStyle}>{users.length}</span>
            </div>
            <div style={listStyle}>
              {users.slice(0, 8).map((standardUser) => (
                <div key={standardUser.user.user_id} style={rowStyle}>
                  <div>
                    <p style={{ fontWeight: 600 }}>{standardUser.user.name}</p>
                    <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{standardUser.user.email}</p>
                  </div>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                    {standardUser.experience_level || "No level"}
                  </span>
                </div>
              ))}
            </div>
            <div style={formRowStyle}>
              <input placeholder="Email to delete" value={userDeleteEmail} onChange={(event) => setUserDeleteEmail(event.target.value)} style={inputStyle} />
              <button onClick={deleteUser} style={dangerButtonStyle}>Delete</button>
            </div>
          </section>

          <section style={cardStyle}>
            <div style={sectionHeaderStyle}>
              <h2 style={sectionTitle}>Ingredients</h2>
              <span style={countStyle}>{ingredients.length}</span>
            </div>
            <div style={formRowStyle}>
              <input placeholder="New ingredient" value={ingredientCreate} onChange={(event) => setIngredientCreate(event.target.value)} style={inputStyle} />
              <button onClick={createIngredient} style={primaryButtonStyle}>Create</button>
            </div>
            <div style={formRowStyle}>
              <input placeholder="Current name" value={ingredientRename.current} onChange={(event) => setIngredientRename((current) => ({ ...current, current: event.target.value }))} style={inputStyle} />
              <input placeholder="New name" value={ingredientRename.next} onChange={(event) => setIngredientRename((current) => ({ ...current, next: event.target.value }))} style={inputStyle} />
              <button onClick={renameIngredient} style={secondaryButtonStyle}>Rename</button>
            </div>
            <div style={formRowStyle}>
              <input placeholder="Ingredient to delete" value={ingredientDelete} onChange={(event) => setIngredientDelete(event.target.value)} style={inputStyle} />
              <button onClick={deleteIngredient} style={dangerButtonStyle}>Delete</button>
            </div>
            <div style={chipWrapStyle}>
              {ingredients.slice(0, 24).map((ingredient) => (
                <span key={ingredient.ingredient_id || ingredient.ingredient_type} style={chipStyle}>
                  {ingredient.ingredient_type}
                </span>
              ))}
            </div>
          </section>
        </div>

        <section className="animate-fade-up delay-2" style={{ ...cardStyle, marginTop: "1.5rem" }}>
          <div style={sectionHeaderStyle}>
            <h2 style={sectionTitle}>Recipes</h2>
            <span style={countStyle}>{recipes.length}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(240px, 0.8fr) minmax(320px, 1.2fr)", gap: "1.5rem" }}>
            <div style={listStyle}>
              {recipes.map((recipe) => (
                <button
                  key={recipe.recipe_id}
                  onClick={() => selectRecipe(recipe.recipe_id)}
                  style={{
                    ...recipeSelectStyle,
                    background: selectedRecipeId === recipe.recipe_id ? "var(--accent-green)" : "var(--bg-secondary)",
                    color: selectedRecipeId === recipe.recipe_id ? "#fff" : "var(--text-primary)",
                  }}
                >
                  <span>{recipeTitle(recipe)}</span>
                  <span style={{ fontSize: "0.8rem", opacity: 0.8 }}>{recipe.cuisine_type || "Other"}</span>
                </button>
              ))}
            </div>

            {selectedRecipe ? (
              <div style={{ display: "grid", gap: "1rem" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                  <input value={recipeForm.name_of_recipe} onChange={(event) => setRecipeForm((current) => ({ ...current, name_of_recipe: event.target.value }))} style={{ ...inputStyle, gridColumn: "1 / -1" }} />
                  <select value={recipeForm.cuisine_type} onChange={(event) => setRecipeForm((current) => ({ ...current, cuisine_type: event.target.value }))} style={inputStyle}>
                    <option value="">Cuisine</option>
                    {CUISINES.map((cuisine) => <option key={cuisine} value={cuisine}>{cuisine}</option>)}
                  </select>
                  <select value={recipeForm.difficulty_level} onChange={(event) => setRecipeForm((current) => ({ ...current, difficulty_level: event.target.value }))} style={inputStyle}>
                    {DIFFICULTIES.map((difficulty) => <option key={difficulty} value={difficulty}>{difficulty}</option>)}
                  </select>
                  <input type="number" min={1} value={recipeForm.servings} onChange={(event) => setRecipeForm((current) => ({ ...current, servings: Number(event.target.value) }))} style={inputStyle} />
                  <textarea value={recipeForm.instructions} onChange={(event) => setRecipeForm((current) => ({ ...current, instructions: event.target.value }))} rows={4} style={{ ...inputStyle, gridColumn: "1 / -1", resize: "vertical" }} />
                </div>
                <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
                  <button onClick={deleteSelectedRecipe} style={dangerButtonStyle}>Delete Recipe</button>
                  <button onClick={updateSelectedRecipe} style={primaryButtonStyle}>Save Recipe</button>
                </div>

                <div style={{ borderTop: "1px solid var(--border)", paddingTop: "1rem" }}>
                  <h3 style={{ ...sectionTitle, marginBottom: "0.75rem" }}>Recipe Ingredients</h3>
                  <div style={formRowStyle}>
                    <input placeholder="Ingredient" value={recipeIngredientForm.ingredient_type} onChange={(event) => setRecipeIngredientForm((current) => ({ ...current, ingredient_type: event.target.value }))} style={inputStyle} />
                    <input type="number" min={1} value={recipeIngredientForm.quantity_required} onChange={(event) => setRecipeIngredientForm((current) => ({ ...current, quantity_required: Number(event.target.value) }))} style={inputStyle} />
                    <select value={recipeIngredientForm.unit} onChange={(event) => setRecipeIngredientForm((current) => ({ ...current, unit: event.target.value }))} style={inputStyle}>
                      {UNITS.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                    </select>
                    <button onClick={addRecipeIngredient} style={secondaryButtonStyle}>Add</button>
                  </div>
                  <div style={listStyle}>
                    {recipeIngredients.map((ingredient) => (
                      <div key={ingredient.ingredient_type} style={rowStyle}>
                        <span>{ingredient.ingredient_type}</span>
                        <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                          <span style={{ color: "var(--text-muted)" }}>{ingredient.quantity_required} {ingredient.unit}</span>
                          <button onClick={() => removeRecipeIngredient(ingredient.ingredient_type)} style={smallDangerButtonStyle}>Remove</button>
                        </div>
                      </div>
                    ))}
                    {recipeIngredients.length === 0 && (
                      <p style={{ color: "var(--text-muted)", padding: "1rem" }}>No ingredients returned.</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ color: "var(--text-muted)", padding: "2rem", textAlign: "center" }}>
                Select a recipe to manage it.
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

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
  alignItems: "center",
  gap: "1rem",
  marginBottom: "1rem",
};
const sectionTitle: React.CSSProperties = {
  fontSize: "1rem",
  fontWeight: 700,
  fontFamily: "'Playfair Display', serif",
};
const countStyle: React.CSSProperties = {
  color: "var(--text-muted)",
  fontSize: "0.85rem",
};
const listStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "0.5rem",
};
const rowStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  gap: "1rem",
  alignItems: "center",
  padding: "0.75rem 1rem",
  background: "var(--bg-secondary)",
  borderRadius: "8px",
};
const formRowStyle: React.CSSProperties = {
  display: "flex",
  gap: "0.75rem",
  flexWrap: "wrap",
  marginTop: "0.75rem",
};
const inputStyle: React.CSSProperties = {
  minWidth: 0,
  flex: "1 1 140px",
  padding: "0.7rem 1rem",
  border: "1.5px solid var(--border)",
  borderRadius: "8px",
  background: "var(--bg-primary)",
  color: "var(--text-primary)",
  fontSize: "0.9rem",
  fontFamily: "'DM Sans', sans-serif",
  outline: "none",
};
const primaryButtonStyle: React.CSSProperties = {
  padding: "0.7rem 1rem",
  borderRadius: "8px",
  border: "none",
  background: "var(--accent-green)",
  color: "#fff",
  fontSize: "0.875rem",
  fontWeight: 600,
  cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif",
};
const secondaryButtonStyle: React.CSSProperties = {
  ...primaryButtonStyle,
  background: "var(--bg-secondary)",
  color: "var(--text-primary)",
  border: "1.5px solid var(--border)",
};
const dangerButtonStyle: React.CSSProperties = {
  ...primaryButtonStyle,
  background: "#fef2f0",
  color: "var(--accent-red)",
};
const smallDangerButtonStyle: React.CSSProperties = {
  ...dangerButtonStyle,
  padding: "0.4rem 0.65rem",
  fontSize: "0.8rem",
};
const chipWrapStyle: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "0.5rem",
  marginTop: "1rem",
};
const chipStyle: React.CSSProperties = {
  padding: "0.35rem 0.65rem",
  borderRadius: "8px",
  background: "var(--bg-secondary)",
  color: "var(--text-secondary)",
  fontSize: "0.8rem",
};
const recipeSelectStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  gap: "0.75rem",
  width: "100%",
  border: "none",
  borderRadius: "8px",
  padding: "0.75rem 1rem",
  cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif",
  textAlign: "left",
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
