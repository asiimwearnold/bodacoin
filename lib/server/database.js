const { neon } = require("@neondatabase/serverless");

let client;
let schemaReady;

function getDatabase() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw Object.assign(new Error("Persistent storage is not configured. Add DATABASE_URL to the server environment."), { statusCode: 503 });
  }
  if (!client) client = neon(connectionString);
  return client;
}

async function ensureDatabaseSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const sql = getDatabase();
      await sql`CREATE TABLE IF NOT EXISTS boda_users (
        user_id TEXT PRIMARY KEY,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS boda_orders (
        order_id UUID PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES boda_users(user_id),
        amount_ugx BIGINT NOT NULL,
        boda_amount NUMERIC(24, 3) NOT NULL,
        ugx_per_boda INTEGER NOT NULL,
        recipient_address TEXT NOT NULL,
        provider_fee_ugx BIGINT,
        reserved_demo_boda NUMERIC(24, 3) NOT NULL DEFAULT 0,
        delivered_demo_boda NUMERIC(24, 3) NOT NULL DEFAULT 0,
        status TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS boda_orders_user_created_idx ON boda_orders(user_id, created_at DESC)`;
      await sql`CREATE TABLE IF NOT EXISTS boda_momo_payments (
        reference_id UUID PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES boda_users(user_id),
        amount NUMERIC(12, 2) NOT NULL,
        currency TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'PENDING',
        credited_demo_boda NUMERIC(24, 2) NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS boda_momo_user_created_idx ON boda_momo_payments(user_id, created_at DESC)`;
      await sql`CREATE TABLE IF NOT EXISTS boda_demo_treasury (
        singleton BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (singleton),
        starting_boda NUMERIC(24, 3) NOT NULL DEFAULT 1000000000,
        available_boda NUMERIC(24, 3) NOT NULL DEFAULT 1000000000,
        reserved_boda NUMERIC(24, 3) NOT NULL DEFAULT 0,
        fulfilled_boda NUMERIC(24, 3) NOT NULL DEFAULT 0,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
      await sql`INSERT INTO boda_demo_treasury(singleton) VALUES (TRUE) ON CONFLICT (singleton) DO NOTHING`;
      await sql`CREATE TABLE IF NOT EXISTS boda_treasury_transfers (
        transfer_id UUID PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES boda_users(user_id),
        recipient_address TEXT NOT NULL,
        amount_boda NUMERIC(24, 6) NOT NULL CHECK (amount_boda > 0),
        status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SUBMITTED', 'CONFIRMED', 'FAILED')),
        tx_hash TEXT,
        error_message TEXT,
        source TEXT NOT NULL DEFAULT 'faucet' CHECK (source IN ('faucet', 'admin')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS boda_treasury_transfers_user_created_idx ON boda_treasury_transfers(user_id, created_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS boda_treasury_transfers_created_idx ON boda_treasury_transfers(created_at DESC)`;
      await sql`CREATE TABLE IF NOT EXISTS boda_support_cases (
        case_id UUID PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES boda_users(user_id),
        subject TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('general', 'account', 'wallet', 'treasury', 'other')),
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED')),
        priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high')),
        resolution TEXT,
        assigned_to TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS boda_support_cases_user_created_idx ON boda_support_cases(user_id, created_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS boda_support_cases_created_idx ON boda_support_cases(created_at DESC)`;
      await sql`CREATE TABLE IF NOT EXISTS boda_admin_audit_log (
        event_id UUID PRIMARY KEY,
        actor_user_id TEXT NOT NULL,
        actor_role TEXT NOT NULL,
        action TEXT NOT NULL,
        target_type TEXT,
        target_id TEXT,
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS boda_admin_audit_created_idx ON boda_admin_audit_log(created_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS boda_admin_audit_actor_created_idx ON boda_admin_audit_log(actor_user_id, created_at DESC)`;
    })().catch((error) => { schemaReady = undefined; throw error; });
  }
  return schemaReady;
}

async function registerUser(userId) {
  await ensureDatabaseSchema();
  const sql = getDatabase();
  await sql`INSERT INTO boda_users(user_id) VALUES (${userId})
    ON CONFLICT (user_id) DO UPDATE SET last_seen_at = NOW()
    WHERE boda_users.last_seen_at < NOW() - INTERVAL '5 minutes'`;
}

function dbError(error) {
  if (error?.statusCode) return error;
  return Object.assign(new Error("Persistent storage could not complete the request. Check the database configuration and try again."), { statusCode: 503 });
}

module.exports = { getDatabase, ensureDatabaseSchema, registerUser, dbError };
