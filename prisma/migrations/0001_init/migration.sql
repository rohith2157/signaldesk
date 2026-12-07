-- PostgreSQL 18 Native Extensions & Trigram/GIN Indexes for Mapped India
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS citext;

-- Fast fuzzy search across canonical entities, startup names, and founder names
CREATE INDEX IF NOT EXISTS idx_canonical_entities_name_trgm ON canonical_entities USING gin ("canonicalName" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_canonical_entities_aliases_gin ON canonical_entities USING gin ("aliases");

CREATE INDEX IF NOT EXISTS idx_startup_name_trgm ON "Startup" USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_founder_name_trgm ON "Founder" USING gin ("fullName" gin_trgm_ops);

-- Fast array containment for skills, hiring signals, canonical entities, and tags
CREATE INDEX IF NOT EXISTS idx_startup_stack_gin ON "Startup" USING gin ("techStack");
CREATE INDEX IF NOT EXISTS idx_startup_hiring_gin ON "Startup" USING gin ("hiringSignals");
CREATE INDEX IF NOT EXISTS idx_startup_entities_gin ON "Startup" USING gin ("canonicalEntities");
CREATE INDEX IF NOT EXISTS idx_founder_edu_gin ON "Founder" USING gin ("educationTags");
CREATE INDEX IF NOT EXISTS idx_founder_comp_gin ON "Founder" USING gin ("pastCompanyTags");
CREATE INDEX IF NOT EXISTS idx_founder_entities_gin ON "Founder" USING gin ("canonicalEntities");
