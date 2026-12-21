import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  doublePrecision,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

export const buildingsTable = pgTable("buildings", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  generalDescription: text("general_description").notNull(),
  city: text("city").notNull(),
  buildingType: text("building_type").notNull(), // Commercial | Residential
  environment: text("environment").notNull().default("Indoor"), // Indoor | Outdoor | Campus
  zoneType: text("zone_type"), // e.g. Office, Container Yard, Ag Corridor, Hospital
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  streetAddressPrivate: text("street_address_private"),
  sharedBy: text("shared_by"), // null if uploaded by own company
  sharingLevel: text("sharing_level").notNull().default("summary"), // private | summary | full
  showBuildingName: boolean("show_building_name").notNull().default(true),
  privateScore: integer("private_score"),
  carrierAScore: integer("carrier_a_score"),
  carrierBScore: integer("carrier_b_score"),
  carrierCScore: integer("carrier_c_score"),
  home5gMbps: integer("home_5g_mbps"),
  latestSurveyDate: text("latest_survey_date").notNull(),
  latestDevice: text("latest_device").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const buildingSurveysTable = pgTable("building_surveys", {
  id: serial("id").primaryKey(),
  buildingId: integer("building_id")
    .notNull()
    .references(() => buildingsTable.id, { onDelete: "cascade" }),
  surveyDate: text("survey_date").notNull(),
  device: text("device").notNull(),
  pointsCount: integer("points_count").notNull().default(24),
  privateScore: integer("private_score"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export interface StoredSurveyMetricRow {
  network: string;
  floor: string;
  readingsCount?: number | null;
  rsrpDbm?: number | null;
  rsrpWeakest10Dbm?: number | null;
  sinrDb?: number | null;
  rsrqDb?: number | null;
  downloadMbps?: number | null;
  uploadMbps?: number | null;
  latencyMs?: number | null;
  coveragePct?: number | null;
  score?: number | null;
}

export const storedSurveysTable = pgTable("stored_surveys", {
  id: serial("id").primaryKey(),
  buildingName: text("building_name").notNull(),
  surveyDate: text("survey_date").notNull(),
  deviceUsed: text("device_used").notNull(),
  streetAddressPrivate: text("street_address_private"),
  sourceFileName: text("source_file_name").notNull(),
  extractionMethod: text("extraction_method").notNull().default("columns"),
  isDemo: boolean("is_demo").notNull().default(false),
  rows: jsonb("rows").$type<StoredSurveyMetricRow[]>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const allianceOpportunitiesTable = pgTable("alliance_opportunities", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  city: text("city").notNull(),
  environment: text("environment").notNull().default("Indoor"), // Indoor | Outdoor | Campus
  recommendedSolution: text("recommended_solution").notNull().default("Private 5G / CBRS"),
  summary: text("summary").notNull(),
  surveyStatus: text("survey_status").notNull(), // covered | needed | not_yet
  buildStatus: text("build_status").notNull(),
  manageStatus: text("manage_status").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const problemAreasTable = pgTable("problem_areas", {
  id: serial("id").primaryKey(),
  areaName: text("area_name").notNull().unique(),
  reportCount: integer("report_count").notNull().default(1),
  summary: text("summary").notNull(),
  status: text("status").notNull().default("Survey needed"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const problemReportsTable = pgTable("problem_reports", {
  id: serial("id").primaryKey(),
  locationType: text("location_type").notNull(),
  issues: jsonb("issues").$type<string[]>().notNull(),
  carrier: text("carrier"),
  cityNeighborhood: text("city_neighborhood").notNull(),
  streetAddressPrivate: text("street_address_private"),
  floorRoomPrivate: text("floor_room_private"),
  allowAdvocacy: boolean("allow_advocacy").notNull().default(false),
  allowContact: boolean("allow_contact").notNull().default(false),
  contactEmail: text("contact_email"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const watchLocationsTable = pgTable("watch_locations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  status: text("status").notNull().default("ok"), // ok | warn | down
  statusDetail: text("status_detail").notNull(),
  currentMbps: integer("current_mbps").notNull(),
  planMbps: integer("plan_mbps").notNull(),
  uptime30d: doublePrecision("uptime_30d").notNull(),
  outages30d: integer("outages_30d").notNull(),
  backupBestCarrier: text("backup_best_carrier").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const watchEventsTable = pgTable("watch_events", {
  id: serial("id").primaryKey(),
  locationId: integer("location_id")
    .notNull()
    .references(() => watchLocationsTable.id, { onDelete: "cascade" }),
  severity: text("severity").notNull(), // down | warn | info
  title: text("title").notNull(),
  detail: text("detail").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const inquiriesTable = pgTable("inquiries", {
  id: serial("id").primaryKey(),
  inquiryType: text("inquiry_type").notNull(), // alliance | watch_trial | report_request
  name: text("name"),
  company: text("company"),
  email: text("email"),
  interest: text("interest"),
  role: text("role"),
  collectionMethod: text("collection_method"),
  buildingsCount: text("buildings_count"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
