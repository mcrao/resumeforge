import {
  pgTable,
  text,
  integer,
  timestamp,
  jsonb,
  boolean,
  varchar,
  index,
} from "drizzle-orm/pg-core";

// Users table - synced from Clerk
export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(), // Clerk user ID
    email: text("email").notNull().unique(),
    name: text("name"),
    subscriptionTier: varchar("subscription_tier", { length: 50 })
      .notNull()
      .default("free"),
    transformsRemaining: integer("transforms_remaining").notNull().default(5),
    atsScoresUsedToday: integer("ats_scores_used_today").notNull().default(0),
    atsScoresResetAt: timestamp("ats_scores_reset_at").defaultNow(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    emailIdx: index("users_email_idx").on(table.email),
  })
);

// Resumes table - uploaded and parsed resumes
export const resumes = pgTable(
  "resumes",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    originalFileUrl: text("original_file_url"),
    parsedJson: jsonb("parsed_json"),
    originalFilename: text("original_filename"),
    fileFormat: varchar("file_format", { length: 20 }), // pdf, docx, txt
    parseConfidence: integer("parse_confidence"), // 0-100
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("resumes_user_idx").on(table.userId),
  })
);

// Transforms table - full JD alignment + PDF generation jobs
export const transforms = pgTable(
  "transforms",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    resumeId: text("resume_id").references(() => resumes.id),
    jdText: text("jd_text"),
    jdTextHash: text("jd_text_hash"),
    jdUrl: text("jd_url"),
    alignedResumeJson: jsonb("aligned_resume_json"),
    alignedPdfUrl: text("aligned_pdf_url"),
    texSourceUrl: text("tex_source_url"),
    templateUsed: varchar("template_used", { length: 50 }).default("classic"),
    atsScore: integer("ats_score"),
    atsBreakdownJson: jsonb("ats_breakdown_json"),
    skillsGap: jsonb("skills_gap"),
    aiSuggestedItems: jsonb("ai_suggested_items"),
    status: varchar("status", { length: 50 }).notNull().default("pending"),
    // pending | parsing | aligning | rendering | completed | failed
    errorMessage: text("error_message"),
    inputTokensUsed: integer("input_tokens_used"),
    outputTokensUsed: integer("output_tokens_used"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    completedAt: timestamp("completed_at"),
  },
  (table) => ({
    userIdx: index("transforms_user_idx").on(table.userId),
    statusIdx: index("transforms_status_idx").on(table.status),
    jdHashIdx: index("transforms_jd_hash_idx").on(table.jdTextHash),
  })
);

// ATS Scores table
export const atsScores = pgTable(
  "ats_scores",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    resumeId: text("resume_id").references(() => resumes.id),
    jdHash: text("jd_hash"),
    overallScore: integer("overall_score").notNull(),
    breakdownJson: jsonb("breakdown_json"),
    topIssues: jsonb("top_issues"),
    suggestions: jsonb("suggestions"),
    isPaidScore: boolean("is_paid_score").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("ats_scores_user_idx").on(table.userId),
    createdIdx: index("ats_scores_created_idx").on(table.createdAt),
  })
);

// Subscriptions table
export const subscriptions = pgTable(
  "subscriptions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" })
      .unique(),
    stripeSubscriptionId: text("stripe_subscription_id").unique(),
    stripeCustomerId: text("stripe_customer_id"),
    tier: varchar("tier", { length: 50 }).notNull(),
    // pulse_monthly | pulse_annual
    status: varchar("status", { length: 50 }).notNull().default("active"),
    currentPeriodEnd: timestamp("current_period_end"),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    stripeSubIdx: index("subscriptions_stripe_sub_idx").on(
      table.stripeSubscriptionId
    ),
  })
);

// Transform Packs - one-time purchases
export const transformPacks = pgTable(
  "transform_packs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    stripePaymentId: text("stripe_payment_id"),
    creditsPurchased: integer("credits_purchased").notNull(),
    creditsUsed: integer("credits_used").notNull().default(0),
    purchasedAt: timestamp("purchased_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("transform_packs_user_idx").on(table.userId),
  })
);
