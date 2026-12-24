export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type PerformerDirectoryRow = {
  id: string;
  category: string;
  name: string;
  other_names: string | null;
  nationality: string | null;
  ethnicity: string | null;
  body_type: string | null;
  age_group: string | null;
  image_url: string | null;
  fields: Json;
  body_shape: string | null;
  breast_type: string | null;
  breast_size: string | null;
  breast_shape: string | null;
  booty_type: string | null;
  booty_size: string | null;
  booty_shape: string | null;
  breast_implant_type: string | null;
  age_sort: number;
};

export type Database = {
  public: {
    Tables: { [_ in never]: never };
    Views: {
      performer_directory: {
        Row: PerformerDirectoryRow;
        Relationships: [];
      };
    };
    Functions: {
      performer_scene_filter_options: {
        Args: { scene_table: string };
        Returns: Json;
      };
      search_performers: {
        Args: { search_term: string };
        Returns: PerformerDirectoryRow[];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
