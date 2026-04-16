export type UserData = {
  experience_level: string | null;
  home_inventory_id: string | null;
  permissions: string | null;
  user: {
    user_id: string;
    name: string;
    email: string;
  };
};