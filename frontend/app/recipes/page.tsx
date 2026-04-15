"use client";
import { useState, useEffect } from "react";
import Nav from "../components/Nav";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authCheck } from "../../utils/authCheck";

type Recipe = {
  id: number;
  name: string;
  cuisine_type: string;
  difficulty_level: string;
  servings: number;
  instructions: string;
};

const MOCK: Recipe[] = [
  {
    id: 1,
    name: "Spaghetti Bolognese",
    cuisine_type: "Italian",
    difficulty_level: "Medium",
    servings: 4,
    instructions:
      "Brown beef, add tomatoes, simmer for 30 min, serve over pasta.",
  },
  {
    id: 2,
    name: "Chicken Stir Fry",
    cuisine_type: "Asian",
    difficulty_level: "Easy",
    servings: 2,
    instructions: "Slice chicken, stir fry with vegetables, add sauce.",
  },
  {
    id: 3,
    name: "Banana Bread",
    cuisine_type: "Baking",
    difficulty_level: "Easy",
    servings: 8,
    instructions:
      "Mash bananas, mix with flour and eggs, bake at 350°F for 60 min.",
  },
  {
    id: 4,
    name: "Beef Tacos",
    cuisine_type: "Mexican",
    difficulty_level: "Easy",
    servings: 4,
    instructions: "Season and cook beef, warm tortillas, add toppings.",
  },
  {
    id: 5,
    name: "Risotto Mushroom",
    cuisine_type: "Italian",
    difficulty_level: "Hard",
    servings: 3,
    instructions:
      "Toast arborio rice, add warm broth ladle by ladle, finish with parmesan.",
  },
];

const diffColor: Record<string, string> = {
  Easy: "var(--accent-green)",
  Medium: "var(--accent-amber)",
  Hard: "var(--accent-red)",
};

const cuisineEmoji: Record<string, string> = {
  Italian: "🇮🇹",
  Asian: "🥢",
  Baking: "🍞",
  Mexican: "🌮",
};

export default function RecipesPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>(MOCK);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const cuisines = [
    "All",
    ...Array.from(new Set(recipes.map((r) => r.cuisine_type))),
  ];
  const filtered = recipes.filter(
    (r) =>
      (filter === "All" || r.cuisine_type === filter) &&
      r.name.toLowerCase().includes(search.toLowerCase()),
  );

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

  const handleDelete = (id: number) =>
    setRecipes((rs) => rs.filter((r) => r.id !== id));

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
        <div
          className="animate-fade-up"
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            marginBottom: "2rem",
          }}
        >
          <div>
            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "0.875rem",
                marginBottom: "0.25rem",
              }}
            >
              Your collection
            </p>
            <h1 style={{ fontSize: "2.2rem", fontWeight: 700 }}>Recipes</h1>
          </div>
          <Link
            href="/recipes/new"
            style={{
              background: "var(--accent-green)",
              color: "#fff",
              textDecoration: "none",
              padding: "0.75rem 1.5rem",
              borderRadius: "10px",
              fontSize: "0.9rem",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              transition: "background 0.15s",
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.background = "var(--accent-green-light)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = "var(--accent-green)")
            }
          >
            + New Recipe
          </Link>
        </div>

        {/* Search + filter */}
        <div
          className="animate-fade-up delay-1"
          style={{
            display: "flex",
            gap: "1rem",
            marginBottom: "1.5rem",
            flexWrap: "wrap",
          }}
        >
          <input
            placeholder="Search recipes…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: "1 1 240px",
              padding: "0.7rem 1rem",
              border: "1.5px solid var(--border)",
              borderRadius: "10px",
              background: "var(--bg-card)",
              fontSize: "0.9rem",
              fontFamily: "'DM Sans', sans-serif",
              outline: "none",
              color: "var(--text-primary)",
            }}
            onFocus={(e) =>
              (e.target.style.borderColor = "var(--accent-green)")
            }
            onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
          />
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {cuisines.map((c) => (
              <button
                key={c}
                onClick={() => setFilter(c)}
                style={{
                  padding: "0.6rem 1rem",
                  borderRadius: "8px",
                  border: "1.5px solid",
                  borderColor:
                    filter === c ? "var(--accent-green)" : "var(--border)",
                  background:
                    filter === c ? "var(--accent-green)" : "var(--bg-card)",
                  color: filter === c ? "#fff" : "var(--text-secondary)",
                  fontSize: "0.85rem",
                  fontWeight: 500,
                  cursor: "pointer",
                  fontFamily: "'DM Sans', sans-serif",
                  transition: "all 0.15s",
                }}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Recipe grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
            gap: "1.25rem",
          }}
        >
          {filtered.map((r, i) => (
            <div
              key={r.id}
              className={`animate-fade-up delay-${Math.min(i + 2, 6)}`}
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-lg)",
                overflow: "hidden",
                boxShadow: "var(--shadow-sm)",
                transition: "box-shadow 0.15s, transform 0.15s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = "var(--shadow-md)";
                e.currentTarget.style.transform = "translateY(-2px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = "var(--shadow-sm)";
                e.currentTarget.style.transform = "";
              }}
            >
              {/* Color bar */}
              <div
                style={{
                  height: "6px",
                  background: `linear-gradient(90deg, ${diffColor[r.difficulty_level]}, ${diffColor[r.difficulty_level]}88)`,
                }}
              />
              <div style={{ padding: "1.25rem" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    marginBottom: "0.75rem",
                  }}
                >
                  <div>
                    <h3
                      style={{
                        fontSize: "1.05rem",
                        fontWeight: 700,
                        marginBottom: "0.2rem",
                      }}
                    >
                      {r.name}
                    </h3>
                    <p
                      style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}
                    >
                      {cuisineEmoji[r.cuisine_type] || "🍽️"} {r.cuisine_type} ·{" "}
                      {r.servings} servings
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
                      whiteSpace: "nowrap",
                      marginLeft: "0.5rem",
                    }}
                  >
                    {r.difficulty_level}
                  </span>
                </div>
                <p
                  style={{
                    color: "var(--text-secondary)",
                    fontSize: "0.85rem",
                    lineHeight: 1.6,
                    marginBottom: "1rem",
                  }}
                >
                  {r.instructions.length > 80
                    ? r.instructions.slice(0, 80) + "…"
                    : r.instructions}
                </p>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <Link
                    href={`/recipes/${r.id}`}
                    style={{
                      flex: 1,
                      textAlign: "center",
                      padding: "0.6rem",
                      borderRadius: "8px",
                      background: "var(--bg-secondary)",
                      color: "var(--text-primary)",
                      fontSize: "0.85rem",
                      fontWeight: 500,
                      textDecoration: "none",
                      transition: "background 0.15s",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "var(--border)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "var(--bg-secondary)")
                    }
                  >
                    View
                  </Link>
                  <Link
                    href={`/recipes/${r.id}/edit`}
                    style={{
                      flex: 1,
                      textAlign: "center",
                      padding: "0.6rem",
                      borderRadius: "8px",
                      background: "var(--accent-green)",
                      color: "#fff",
                      fontSize: "0.85rem",
                      fontWeight: 500,
                      textDecoration: "none",
                      transition: "background 0.15s",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background =
                        "var(--accent-green-light)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "var(--accent-green)")
                    }
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDelete(r.id)}
                    style={{
                      padding: "0.6rem 0.75rem",
                      borderRadius: "8px",
                      background: "#fef2f0",
                      color: "var(--accent-red)",
                      border: "none",
                      fontSize: "0.85rem",
                      cursor: "pointer",
                      transition: "background 0.15s",
                      fontFamily: "'DM Sans', sans-serif",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "#fce4e0")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "#fef2f0")
                    }
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Empty state */}
          {filtered.length === 0 && (
            <div
              style={{
                gridColumn: "1 / -1",
                textAlign: "center",
                padding: "4rem 2rem",
                color: "var(--text-muted)",
              }}
            >
              <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>✦</div>
              <p
                style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: "1.2rem",
                  marginBottom: "0.5rem",
                }}
              >
                No recipes found
              </p>
              <p style={{ fontSize: "0.9rem" }}>
                Try a different search or add a new recipe
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
