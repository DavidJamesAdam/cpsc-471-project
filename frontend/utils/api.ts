const API_BASE = (process.env.NEXT_PUBLIC_LOCAL_HOST || "http://localhost:8000/").replace(
  /\/?$/,
  "/",
);

type RequestOptions = RequestInit & {
  json?: unknown;
};

export async function apiFetch<T>(
  path: string,
  { json, headers, ...options }: RequestOptions = {},
): Promise<T> {
  const normalizedPath = path.replace(/^\//, "");
  const response = await fetch(`${API_BASE}${normalizedPath}`, {
    credentials: "include",
    headers: {
      ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: json !== undefined ? JSON.stringify(json) : options.body,
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = await response.json();
      if (typeof body?.detail === "string") {
        message = body.detail;
      } else if (typeof body?.detail?.detail === "string") {
        const missing = Array.isArray(body.detail.missing_ingredients)
          ? ` Missing: ${body.detail.missing_ingredients.join(", ")}.`
          : "";
        message = `${body.detail.detail}.${missing}`;
      } else if (body?.detail) {
        message = JSON.stringify(body.detail);
      }
    } catch {
      // Keep the status-based message if the response is not JSON.
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export type BackendRecipe = {
  recipe_id: string;
  name_of_recipe: string;
  instructions?: string | null;
  difficulty_level?: string | null;
  cuisine_type?: string | null;
  servings?: number | null;
  user_id?: string | null;
};

export type BackendUser = {
  user_id: string;
  name: string;
  email: string;
};

export type BackendStandardUser = {
  user: BackendUser;
  experience_level?: string | null;
  home_inventory_id?: string | null;
};

export type RecipeIngredient = {
  ingredient_type: string;
  quantity_required: number;
  unit: string;
};

export type InventoryItem = {
  ingredient_type: string;
  current_quantity: number;
};

export type BackendIngredient = {
  ingredient_id?: string | null;
  ingredient_type: string;
  user_id?: string | null;
};

export type GroceryListItem = {
  grocery_item_id: string;
  list_id: string;
  qty_needed?: number | null;
  ingredient_id?: string | null;
};

export type GroceryListWithItems = {
  list_id: string;
  user_id?: string | null;
  grocery_list_items: GroceryListItem[];
};

export function recipeTitle(recipe: BackendRecipe) {
  return recipe.name_of_recipe || "Untitled recipe";
}

export async function ensureIngredient(ingredientType: string) {
  const name = ingredientType.trim();
  if (!name) {
    throw new Error("Ingredient name is required.");
  }

  try {
    const ingredient = await apiFetch<BackendIngredient>("ingredients/", {
      method: "POST",
      json: { ingredient_type: name },
    });
    return ingredient.ingredient_type;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (!message.toLowerCase().includes("already exists")) {
      throw error;
    }

    const ingredients = await apiFetch<BackendIngredient[]>("ingredients/");
    const existing = ingredients.find(
      (ingredient) => ingredient.ingredient_type.toLowerCase() === name.toLowerCase(),
    );
    return existing?.ingredient_type || name.toLowerCase();
  }
}
