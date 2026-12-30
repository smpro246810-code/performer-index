export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type PerformerRow = {
  id: string;
  created_at: string;
  updated_at: string;
  Name: string;
  Aliases: string[] | null;
  Gender: string | null;
  Category: string;
  Rating: number | null;
  Rank: number | null;
  Age: number | null;
  Born: string | null;
  "Years active": string | null;
  Birthplace: string | null;
  Nationality: string[] | null;
  Ethnicity: string[] | null;
  Professions: string[] | null;
  Sexuality: string | null;
  "Hair Color": string[] | null;
  "Eye Color": string | null;
  Height: number | null;
  Weight: number | null;
  Measurements: string | null;
  "Bra/Cup Size": string | null;
  Tattoos: string[] | null;
  Piercings: string[] | null;
  "Pubic Hair": string[] | null;
  Performances: string[] | null;
  "Body Type": string | null;
  "Body Shape": string | null;
  "Breast Type": string | null;
  "Breast Implant Type": string | null;
  "Breast Size": string | null;
  "Breast Shape": string | null;
  "Booty Type": string | null;
  "Booty Size": string | null;
  "Booty Shape": string | null;
  "Age Group": string | null;
  "SimpCity(XXX)": string | null;
  "SimpCity(OF)": string | null;
  "SimpCity(Insta)": string | null;
  "SimpCity(Celeb)": string | null;
  Babepedia: string | null;
  Boobpedia: string | null;
  "Porn Pics": string | null;
  "TW Pornstars": string | null;
  "Profile Image URLs": string[] | null;
  "Picture Sets": string[] | null;
  Leakshaven: string | null;
  Bunkr: string[] | null;
  WatchPorn: string | null;
  FoxPrn: string | null;
  HQporner: string | null;
  WhoresHub: string | null;
  Eporner: string | null;
  Perverzija: string | null;
  PornTrex: string | null;
  TNAFlix: string | null;
  "Other Sites": string[] | null;
  "Last Simp Seen?": string | null;
  "TeleSave?": boolean | null;
  Died: string | null;
  Favorite: boolean;
};

type SceneRow = {
  id: string;
  created_at: string;
  updated_at: string;
  Name: string;
  "Release Date": string | null;
  Duration: number | null;
  "Female Tag Partners": string[] | null;
  "Trans Tag Partners": string[] | null;
  "Male Tag Partners": string[] | null;
  "Network/Studio": string | null;
  "Site/Webserie": string | null;
  "Scene Type": string | null;
  Title: string;
  "Thumbnail URLs": string[] | null;
  "Video Stills URLs": string[] | null;
  "Video Quality": string[] | null;
  "Picture Sets": string[] | null;
  "Video Links": string[] | null;
  "Source URL": string | null;
  "Data18/IAFD URL": string[] | null;
  "Data18 Scene Id": number | null;
  TeleLabel: string | null;
  "Is VR Video?": boolean | null;
  "TeleSave?": boolean | null;
  "Telegram Link": string | null;
  Story: string | null;
  Categories: Json | null;
  Favorite: boolean;
};

type CustomOptionsRow = {
  ID: number;
  Quality: string | null;
  Ethnicity: string | null;
  "Nationality (North America)": string | null;
  "Nationality (South America)": string | null;
  "Nationality (Asia)": string | null;
  "Nationality (Europe)": string | null;
  "Nationality (Africa)": string | null;
  "Nationality (Oceania)": string | null;
  "Body Type": string | null;
  "Body Shape": string | null;
  "Breast Type": string | null;
  "Breast Implant Type": string | null;
  "Breast Size": string | null;
  "Breast Shape": string | null;
  "Booty Type": string | null;
  "Booty Size": string | null;
  "Booty Shape": string | null;
  Age: string | null;
};

type DistributorOptionRow = {
  ID: number;
  Distributor: string | null;
};

type NetworkStudioOptionRow = {
  ID: number;
  Distributor: string | null;
  Studio: string | null;
};

export type Database = {
  public: {
    Tables: {
      Performers: {
        Row: PerformerRow;
        Insert: Partial<PerformerRow> & Pick<PerformerRow, "Name" | "Category">;
        Update: Partial<PerformerRow>;
        Relationships: [];
      };
      Scenes: {
        Row: SceneRow;
        Insert: Partial<SceneRow> & Pick<SceneRow, "Name" | "Title">;
        Update: Partial<SceneRow>;
        Relationships: [];
      };
      ScenePerformers: {
        Row: { scene_id: string; performer_id: string };
        Insert: { scene_id: string; performer_id: string };
        Update: Partial<{ scene_id: string; performer_id: string }>;
        Relationships: [];
      };
      "Custom Options": {
        Row: CustomOptionsRow;
        Insert: CustomOptionsRow;
        Update: Partial<CustomOptionsRow>;
        Relationships: [];
      };
      "Distributor Options": {
        Row: DistributorOptionRow;
        Insert: Partial<DistributorOptionRow> &
          Pick<DistributorOptionRow, "ID">;
        Update: Partial<DistributorOptionRow>;
        Relationships: [];
      };
      "Network Studio Options": {
        Row: NetworkStudioOptionRow;
        Insert: Partial<NetworkStudioOptionRow> &
          Pick<NetworkStudioOptionRow, "ID">;
        Update: Partial<NetworkStudioOptionRow>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
