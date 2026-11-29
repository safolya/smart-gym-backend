require("dotenv").config();

const { Client } = require("pg");

async function checkTestDatabase() {
    const connectionString = process.env.TEST_DATABASE_URL;

    if (!connectionString) {
        throw new Error("TEST_DATABASE_URL is missing");
    }

    const client = new Client({ connectionString });

    try {
        await client.connect();

        console.log(
            "Jest database host:",
            new URL(connectionString).hostname
        );

        const result = await client.query(`
            SELECT
                current_database() AS database,

                EXISTS (
                    SELECT 1
                    FROM information_schema.columns
                    WHERE table_schema = 'public'
                    AND table_name = 'Notification'
                    AND column_name = 'idempotencyKey'
                ) AS has_idempotency_column,

                EXISTS (
                    SELECT 1
                    FROM pg_indexes
                    WHERE schemaname = 'public'
                    AND tablename = 'Notification'
                    AND indexname =
                        'Notification_idempotencyKey_key'
                ) AS has_idempotency_index,

                to_regclass(
                    'public."_prisma_migrations"'
                ) AS migrations_table;
        `);

        console.table(result.rows);

    } catch (error) {
        console.error("Test database diagnostic failed:", error.message);
    } finally {
        await client.end();
    }
}

checkTestDatabase();