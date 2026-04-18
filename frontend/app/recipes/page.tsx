"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Nav from "../components/Nav";
import { authCheck } from "../../utils/authCheck";
import { apiFetch, BackendRecipe, recipeTitle } from "../../utils/api";
import { ToggleButton } from "@mui/material";
import { UserData } from "../types/Types";

type Recipe = {
  id: string;
  name: string;
  cuisine_type: string;
  difficulty_level: string;
  servings: number;
  instructions: string;
  user_id: string | null;
};

type MissingIngredient = {
  ingredient_id: string;
  ingredient_type: string;
  qty_missing: number;
};

const diffColor: Record<string, string> = {
  Easy: "var(--accent-green)",
  Medium: "var(--accent-amber)",
  Hard: "var(--accent-red)",
};

const cuisineCode: Record<string, string> = {
  Italian: "IT",
  Asian: "AS",
  Baking: "BK",
  Mexican: "MX",
  American: "US",
  French: "FR",
  Indian: "IN",
  Mediterranean: "MD",
};

function toRecipe(recipe: BackendRecipe): Recipe {
  return {
    id: recipe.recipe_id,
    name: recipeTitle(recipe),
    cuisine_type: recipe.cuisine_type || "Other",
    difficulty_level: recipe.difficulty_level || "Easy",
    servings: recipe.servings || 1,
    instructions: recipe.instructions || "",
    user_id: recipe.user_id || null,
  };
}

export default function RecipesPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [scope, setScope] = useState<"mine" | "all">("mine");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showMakeableOnly, setShowMakeableOnly] = useState(false);
  const [makeableIds, setMakeableIds] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loadError, setLoadError] = useState("");
  const [success, setSuccess] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserData | null>(null);

  const loadRecipes = async (nextScope = scope) => {
    const path = nextScope === "mine" ? "recipes/user" : "recipes/";
    const recipeRows = await apiFetch<BackendRecipe[]>(path);
    const nextRecipes = recipeRows.map(toRecipe);
    setRecipes(nextRecipes);
    setSelectedIds(new Set());

    const ids = nextRecipes.map((r) => r.id);
    if (ids.length > 0) {
      const params = new URLSearchParams();
      ids.forEach((id) => params.append("recipe_ids", id));
      const makeable = await apiFetch<string[]>(`grocery-list/makeable?${params.toString()}`).catch(() => []);
      setMakeableIds(new Set(makeable));
    } else {
      setMakeableIds(new Set());
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const [, , userData] = await Promise.all([
          authCheck(),
          loadRecipes("mine"),
          apiFetch<UserData>("users/me"),
        ]);
        setCurrentUser(userData);
        setAuthorized(true);
      } catch (error) {
        console.log(error);
        if (error instanceof Error && error.message.includes("authenticated")) {
          router.push("/");
        } else {
          setLoadError("Could not load recipes.");
          setAuthorized(true);
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  if (!authorized) {
    return null;
  }

  const cuisines = [
    "All",
    ...Array.from(new Set(recipes.map((recipe) => recipe.cuisine_type))),
  ];
  const filtered = recipes.filter(
    (recipe) =>
      (filter === "All" || recipe.cuisine_type === filter) &&
      recipe.name.toLowerCase().includes(search.toLowerCase()) &&
      (!showMakeableOnly || makeableIds.has(recipe.id)),
  );

  const handleScopeChange = async (nextScope: "mine" | "all") => {
    setScope(nextScope);
    setLoadError("");
    setSuccess("");
    try {
      await loadRecipes(nextScope);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load recipes.");
    }
  };

  const toggleSelected = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const addSelectedToGroceries = async () => {
    if (selectedIds.size === 0) return;
    setBulkBusy(true);
    setLoadError("");
    setSuccess("");
    try {
      const results = await Promise.all(
        Array.from(selectedIds).map((id) =>
          apiFetch<unknown[]>(`grocery-list/items/${id}`, { method: "POST" }),
        ),
      );
      const addedCount = results.reduce((sum, rows) => sum + rows.length, 0);
      setSuccess(
        addedCount > 0
          ? `Added ${addedCount} missing item${addedCount === 1 ? "" : "s"} from ${selectedIds.size} recipe${selectedIds.size === 1 ? "" : "s"}.`
          : "Missing ingredients were already on your grocery list.",
      );
      setSelectedIds(new Set());
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not add missing ingredients.");
    } finally {
      setBulkBusy(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await apiFetch(`recipes/${id}`, { method: "DELETE" });
      setRecipes((current) => current.filter((recipe) => recipe.id !== id));
    } catch (error) {
      console.log(error);
      setLoadError("Could not delete that recipe.");
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <Nav />
      <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "80px 2rem 3rem" }}>
        <div className="animate-fade-up" style={headerStyle}>
          <div>
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: "0.25rem" }}>
              {scope === "mine" ? "Your collection" : "Recipe database"}
            </p>
            <h1 style={{ fontSize: "2.2rem", fontWeight: 700 }}>Recipes</h1>
            {loadError && <p style={{ color: "var(--accent-red)", marginTop: "0.5rem" }}>{loadError}</p>}
            {success && <p style={{ color: "var(--accent-green)", marginTop: "0.5rem" }}>{success}</p>}
          </div>
          <Link href="/recipes/new" style={primaryLinkStyle}>+ New Recipe</Link>
        </div>

        <div className="animate-fade-up delay-1" style={toolbarStyle}>
          <input
            placeholder="Search recipes..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            style={inputStyle}
          />
          <button onClick={() => handleScopeChange("mine")} style={toggleButtonStyle(scope === "mine")}>My Recipes</button>
          <button onClick={() => handleScopeChange("all")} style={toggleButtonStyle(scope === "all")}>All Recipes</button>
          <ToggleButton
            value="makeable"
            selected={showMakeableOnly}
            onClick={() => setShowMakeableOnly((current) => !current)}
            style={makeableToggleStyle(showMakeableOnly)}
          >
            {showMakeableOnly ? "✓ " : "○ "}Can Make Now
          </ToggleButton>
          <button onClick={addSelectedToGroceries} disabled={selectedIds.size === 0 || bulkBusy} style={bulkButtonStyle}>
            {bulkBusy ? "Adding..." : `Add Selected Missing (${selectedIds.size})`}
          </button>
        </div>

        <div className="animate-fade-up delay-1" style={{ ...toolbarStyle, marginTop: 0 }}>
          {cuisines.map((cuisine) => (
            <button
              key={cuisine}
              onClick={() => setFilter(cuisine)}
              style={{
                ...filterButtonStyle,
                borderColor: filter === cuisine ? "var(--accent-green)" : "var(--border)",
                background: filter === cuisine ? "var(--accent-green)" : "var(--bg-card)",
                color: filter === cuisine ? "#fff" : "var(--text-secondary)",
              }}
            >
              {cuisine}
            </button>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.25rem" }}>
          {filtered.map((recipe, index) => {
            const color = diffColor[recipe.difficulty_level] || "var(--accent-green)";
            return (
              <div key={recipe.id} className={`animate-fade-up delay-${Math.min(index + 2, 6)}`} style={cardStyle}>
                <div style={{ height: "6px", background: `linear-gradient(90deg, ${color}, ${color}88)` }} />
                <div style={{ padding: "1.25rem" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.75rem", marginBottom: "0.75rem" }}>
                    <label style={selectLabelStyle}>
                      <input type="checkbox" checked={selectedIds.has(recipe.id)} onChange={() => toggleSelected(recipe.id)} />
                      Select
                    </label>
                    {makeableIds.has(recipe.id) && <span style={makeableStyle}>Can make</span>}
                  </div>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "0.75rem" }}>
                    <div>
                      <h3 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "0.2rem" }}>{recipe.name}</h3>
                      <p style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                        {cuisineCode[recipe.cuisine_type] || "FO"} {recipe.cuisine_type} · {recipe.servings} servings
                      </p>
                    </div>
                    <span style={{ ...pillStyle, background: color + "18", color }}>{recipe.difficulty_level}</span>
                  </div>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", lineHeight: 1.6, marginBottom: "1rem", minHeight: "2.7rem" }}>
                    {recipe.instructions
                      ? recipe.instructions.length > 80
                        ? recipe.instructions.slice(0, 80) + "..."
                        : recipe.instructions
                      : "No instructions added yet."}
                  </p>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <Link href={`/recipes/${recipe.id}`} style={secondaryActionStyle}>View</Link>
                    {(currentUser?.permissions === "admin" || recipe.user_id === currentUser?.user?.user_id) && (
                      <Link href={`/recipes/${recipe.id}/edit`} style={primaryActionStyle}>Edit</Link>
                    )}
                    {(currentUser?.permissions === "admin" || recipe.user_id === currentUser?.user?.user_id) && (
                      <button onClick={() => handleDelete(recipe.id, recipe.name)} style={dangerActionStyle}>×</button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "4rem 2rem", color: "var(--text-muted)" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>+</div>
              <p style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.2rem", marginBottom: "0.5rem" }}>
                No recipes found
              </p>
              <p style={{ fontSize: "0.9rem" }}>Try a different search or add a new recipe</p>
            </div>
          )}
        </div>
      </main>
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
  gap: "0.75rem",
  marginBottom: "1rem",
  flexWrap: "wrap",
};
const inputStyle: React.CSSProperties = {
  flex: "1 1 240px",
  padding: "0.7rem 1rem",
  border: "1.5px solid var(--border)",
  borderRadius: "10px",
  background: "var(--bg-card)",
  fontSize: "0.9rem",
  fontFamily: "'DM Sans', sans-serif",
  outline: "none",
  color: "var(--text-primary)",
};
const primaryLinkStyle: React.CSSProperties = {
  background: "var(--accent-green)",
  color: "#fff",
  textDecoration: "none",
  padding: "0.75rem 1.5rem",
  borderRadius: "10px",
  fontSize: "0.9rem",
  fontWeight: 600,
};
const filterButtonStyle: React.CSSProperties = {
  padding: "0.6rem 1rem",
  borderRadius: "8px",
  border: "1.5px solid",
  fontSize: "0.85rem",
  fontWeight: 500,
  cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif",
};
const toggleButtonStyle = (active: boolean): React.CSSProperties => ({
  ...filterButtonStyle,
  borderColor: active ? "var(--accent-green)" : "var(--border)",
  background: active ? "var(--accent-green)" : "var(--bg-card)",
  color: active ? "#fff" : "var(--text-secondary)",
});
const makeableToggleStyle = (active: boolean): React.CSSProperties => ({
  ...filterButtonStyle,
  borderColor: active ? "var(--accent-green)" : "var(--border)",
  background: active ? "var(--accent-green)" : "var(--bg-card)",
  color: active ? "#fff" : "var(--text-muted)",
  borderStyle: "dashed",
  ...(active && { borderStyle: "solid" }),
});
const bulkButtonStyle: React.CSSProperties = {
  ...filterButtonStyle,
  background: "var(--accent-amber)",
  borderColor: "var(--accent-amber)",
  color: "#fff",
};
const cardStyle: React.CSSProperties = {
  background: "var(--bg-card)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-lg)",
  overflow: "hidden",
  boxShadow: "var(--shadow-sm)",
};
const selectLabelStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "0.4rem",
  color: "var(--text-muted)",
  fontSize: "0.8rem",
};
const makeableStyle: React.CSSProperties = {
  color: "var(--accent-green)",
  background: "rgba(74,103,65,0.12)",
  borderRadius: "8px",
  padding: "0.2rem 0.5rem",
  fontSize: "0.75rem",
  fontWeight: 700,
};
const pillStyle: React.CSSProperties = {
  fontSize: "0.75rem",
  fontWeight: 600,
  padding: "0.2rem 0.6rem",
  borderRadius: "20px",
  whiteSpace: "nowrap",
  marginLeft: "0.5rem",
};
const secondaryActionStyle: React.CSSProperties = {
  flex: 1,
  textAlign: "center",
  padding: "0.6rem",
  borderRadius: "8px",
  background: "var(--bg-secondary)",
  color: "var(--text-primary)",
  fontSize: "0.85rem",
  fontWeight: 500,
  textDecoration: "none",
};
const primaryActionStyle: React.CSSProperties = {
  ...secondaryActionStyle,
  background: "var(--accent-green)",
  color: "#fff",
};
const dangerActionStyle: React.CSSProperties = {
  padding: "0.6rem 0.75rem",
  borderRadius: "8px",
  background: "#fef2f0",
  color: "var(--accent-red)",
  border: "none",
  fontSize: "0.85rem",
  cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif",
};
