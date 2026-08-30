export type ProfileAvatarOption = {
  id: string;
  url: string;
};

export type ProfileResponse = {
  name: string;
  username?: string | null;
  age: string;
  gender: string | null;
  goals: string[];
  frequency: string | null;
  experience: string | null;
  session_length: string | null;
  limitations: string;
  height: string;
  height_unit: "cm" | "ft";
  weight: string;
  weight_unit: "kg" | "lbs";
  body_goal: string;
  body_goal_date: string;
  train_location: string | null;
  favourite_exercises: string[];
  avatar_id: string | null;
  updated_at: string | null;
};

export type ProfileUpdateRequest = {
  name?: string;
  username?: string;
  age?: string;
  gender?: string | null;
  goals?: string[];
  frequency?: string | null;
  experience?: string | null;
  session_length?: string | null;
  limitations?: string;
  height?: string;
  height_unit?: "cm" | "ft";
  weight?: string;
  weight_unit?: "kg" | "lbs";
  body_goal?: string;
  body_goal_date?: string;
  train_location?: string | null;
  favourite_exercises?: string[];
  avatar_id?: string | null;
};

export type AvatarListResponse = {
  avatars: ProfileAvatarOption[];
};
