Endpoints still needed:

User
~~- Update user profile~~
~~- Delete user profile (admin only)~~

Grocery List
~~- Create grocery list~~
~~- Get grocery list (and all items) for currently logged in user~~

Grocery list item
~~- Create new entry(s) based on recipe ingredients~~
~~- Get items to display~~
~~- Allow user to delete items from grocery list~~

Home Inventory
~~- Get home inventory for currently logged in user~~
~~- Delete/update home inventory item if recipe is "used"~~
  - ~~Allow user to delete items as well~~
~~- Update quantity of current items in inventory~~

Ingredients
~~- Get all ingredients~~
~~- Update name of ingredient (Admin only)~~
~~- Delete ingredient from DB (Admin only)~~

Pantry transation (Might get rid of this table)
- When a recipe is used, pantry transaction creates  anew transaction that reduces the quantity of item in inventory
  - If inventory quantity is negative, add that item to grocery list and notify user recipe can't be cooked

Recipes
~~- Allow user to create recipe~~
~~- Allow user to get own recipes and search DB for all recipes~~
~~- Allow admin to update any recipe (requires admin auth check)~~
~~- Allow user to update own recipe~~
  ~~- User cannot update other users recipes~~
~~- Allow admin to delete any recipe (requires admin auth check)~~
~~- Allow user to delete own recipe~~
  ~~- Can't delete other user's recipe~~

Recipe ingredient
~~- Only populates when recipe is created~~
  ~~- Used for retrieving ingredients for a specific recipe~~
~~- Get all ingredients based for specific recipe~~
~~- Would update based on user Updating recipe~~
~~- Tuples would be removed/added as user updates recipe~~

