"use client";
import { useState, useEffect } from "react";
import Nav from "../components/Nav";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authCheck } from "../../utils/authCheck";
import {
  apiFetch,
  BackendIngredient,
  BackendRecipe,
  GroceryListWithItems,
  InventoryItem,
  recipeTitle,
} from "../../utils/api";

type Recipe = {
  id: string;
  name: string;
  cuisine_type: string;
  difficulty_level: string;
  servings: number;
};
type DashboardInventoryItem = {
  ingredient_name: string;
  current_quantity: number;
  unit: string;
};
type GroceryItem = {
  ingredient_name: string;
  qty_needed: number;
  unit: string;
};

const diffColor: Record<string, string> = {
  Easy: "var(--accent-green)",
  Medium: "var(--accent-amber)",
  Hard: "var(--accent-red)",
};

export default function DashboardPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [inventory, setInventory] = useState<DashboardInventoryItem[]>([]);
  const [grocery, setGrocery] = useState<GroceryItem[]>([]);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        await authCheck();
        const [recipeRows, inventoryRows, groceryList, ingredientRows] =
          await Promise.all([
            apiFetch<BackendRecipe[]>("recipes/user"),
            apiFetch<InventoryItem[]>("home_inventory/"),
            apiFetch<GroceryListWithItems>("grocery-list/"),
            apiFetch<BackendIngredient[]>("ingredients/"),
          ]);

        const ingredientById = new Map(
          ingredientRows.map((item) => [item.ingredient_id, item.ingredient_type]),
        );

        setRecipes(
          recipeRows.slice(0, 3).map((recipe) => ({
            id: recipe.recipe_id,
            name: recipeTitle(recipe),
            cuisine_type: recipe.cuisine_type || "Other",
            difficulty_level: recipe.difficulty_level || "Easy",
            servings: recipe.servings || 1,
          })),
        );
        setInventory(
          inventoryRows.slice(0, 6).map((item) => ({
            ingredient_name: item.ingredient_type,
            current_quantity: item.current_quantity,
            unit: "",
          })),
        );
        setGrocery(
          groceryList.grocery_list_items.slice(0, 5).map((item) => ({
            ingredient_name:
              ingredientById.get(item.ingredient_id) || "Unknown ingredient",
            qty_needed: item.qty_needed || 0,
            unit: "",
          })),
        );
        setAuthorized(true);
      } catch (e) {
        console.log(e);
        if (e instanceof Error && e.message.includes("authenticated")) {
          router.push("/");
        } else {
          setLoadError("Could not load dashboard data.");
          setAuthorized(true);
        }
      }
    })();
  }, [router]);

  if (!authorized) {
    return null;
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <Nav />
      <main
        style={{
          paddingTop: "80px",
          maxWidth: "1200px",
          margin: "0 auto",
          padding: "80px 2rem 3rem",
        }}
      >
        {/* Header */}
        <div className="animate-fade-up" style={{ marginBottom: "2.5rem" }}>
          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.875rem",
              marginBottom: "0.25rem",
            }}
          >
            Good morning
          </p>
          <h1 style={{ fontSize: "2.2rem", fontWeight: 700, lineHeight: 1.1 }}>
            What are we cooking?
          </h1>
          {loadError && (
            <p style={{ color: "var(--accent-red)", marginTop: "0.75rem" }}>
              {loadError}
            </p>
          )}
        </div>

        {/* Stats row */}
        <div
          className="animate-fade-up delay-1"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "1rem",
            marginBottom: "2rem",
          }}
        >
          {[
            {
              label: "Recipes",
              value: recipes.length,
              icon: "✦",
              color: "var(--accent-green)",
              href: "/recipes",
            },
            {
              label: "Ingredients",
              value: inventory.length,
              icon: "◫",
              color: "var(--accent-amber)",
              href: "/inventory",
            },
            {
              label: "To Buy",
              value: grocery.length,
              icon: "◎",
              color: "var(--accent-red)",
              href: "/grocery",
            },
          ].map((s) => (
            <Link
              key={s.label}
              href={s.href}
              style={{ textDecoration: "none" }}
            >
              <div
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-lg)",
                  padding: "1.5rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  boxShadow: "var(--shadow-sm)",
                  cursor: "pointer",
                  transition: "box-shadow 0.15s",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.boxShadow = "var(--shadow-md)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.boxShadow = "var(--shadow-sm)")
                }
              >
                <div>
                  <p
                    style={{
                      fontSize: "0.8rem",
                      color: "var(--text-muted)",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      marginBottom: "0.4rem",
                    }}
                  >
                    {s.label}
                  </p>
                  <p
                    style={{
                      fontSize: "2rem",
                      fontWeight: 700,
                      fontFamily: "'Playfair Display', serif",
                      color: "var(--text-primary)",
                    }}
                  >
                    {s.value}
                  </p>
                </div>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: "12px",
                    background: s.color + "18",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1.2rem",
                    color: s.color,
                  }}
                >
                  {s.icon}
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Main grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "1.5rem",
          }}
        >
          {/* Recent Recipes */}
          <div className="animate-fade-up delay-2" style={cardStyle}>
            <div style={cardHeaderStyle}>
              <h2 style={cardTitleStyle}>Recent Recipes</h2>
              <Link href="/recipes" style={linkStyle}>
                View all →
              </Link>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
              }}
            >
              {recipes.map((r) => (
                <div
                  key={r.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0.85rem 1rem",
                    background: "var(--bg-secondary)",
                    borderRadius: "10px",
                    transition: "background 0.15s",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "var(--border)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "var(--bg-secondary)")
                  }
                >
                  <div>
                    <p style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                      {r.name}
                    </p>
                    <p
                      style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}
                    >
                      {r.cuisine_type} · {r.servings} servings
                    </p>
                  </div>
                  <span
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      padding: "0.2rem 0.6rem",
                      borderRadius: "20px",
                      background: diffColor[r.difficulty_level] + "18",
                      color: diffColor[r.difficulty_level],
                    }}
                  >
                    {r.difficulty_level}
                  </span>
                </div>
              ))}
            </div>
            <Link
              href="/recipes/new"
              style={{
                display: "block",
                marginTop: "1rem",
                textAlign: "center",
                padding: "0.75rem",
                borderRadius: "10px",
                border: "1.5px dashed var(--border)",
                color: "var(--text-muted)",
                fontSize: "0.875rem",
                textDecoration: "none",
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "var(--accent-green)";
                e.currentTarget.style.color = "var(--accent-green)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "var(--border)";
                e.currentTarget.style.color = "var(--text-muted)";
              }}
            >
              + New Recipe
            </Link>
          </div>

          {/* Grocery List */}
          <div className="animate-fade-up delay-3" style={cardStyle}>
            <div style={cardHeaderStyle}>
              <h2 style={cardTitleStyle}>Grocery List</h2>
              <Link href="/grocery" style={linkStyle}>
                View all →
              </Link>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.6rem",
              }}
            >
              {grocery.map((g, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.75rem 1rem",
                    background: "var(--bg-secondary)",
                    borderRadius: "10px",
                  }}
                >
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: "6px",
                      border: "1.5px solid var(--border)",
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: "0.9rem", fontWeight: 500 }}>
                      {g.ingredient_name}
                    </p>
                  </div>
                  <span
                    style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}
                  >
                    {g.qty_needed} {g.unit}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Inventory snapshot */}
          <div
            className="animate-fade-up delay-4"
            style={{ ...cardStyle, gridColumn: "1 / -1" }}
          >
            <div style={cardHeaderStyle}>
              <h2 style={cardTitleStyle}>Inventory Snapshot</h2>
              <Link href="/inventory" style={linkStyle}>
                Manage →
              </Link>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                gap: "0.75rem",
              }}
            >
              {inventory.map((item, i) => (
                <div
                  key={i}
                  style={{
                    padding: "1rem",
                    background: "var(--bg-secondary)",
                    borderRadius: "10px",
                    borderLeft: "3px solid var(--accent-green)",
                  }}
                >
                  <p
                    style={{
                      fontWeight: 600,
                      fontSize: "0.9rem",
                      marginBottom: "0.25rem",
                    }}
                  >
                    {item.ingredient_name}
                  </p>
                  <p
                    style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}
                  >
                    {item.current_quantity} {item.unit}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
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
const cardHeaderStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  marginBottom: "1.25rem",
};
const cardTitleStyle: React.CSSProperties = {
  fontSize: "1.1rem",
  fontWeight: 700,
};
const linkStyle: React.CSSProperties = {
  fontSize: "0.85rem",
  color: "var(--accent-green)",
  textDecoration: "none",
  fontWeight: 500,
};
