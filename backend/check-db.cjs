require("dotenv").config();

const { Client } = require("pg");

async function checkDatabase() {
    const connectionString = process.env.DATABASE_URL;
    const client = new Client({ connectionString });

    try {
        await client.connect();

        console.log(
            "Connected host:",
            new URL(connectionString).hostname
        );

        const tableCheck = await client.query(`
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
                ) AS has_idempotency_index;
        `);

        console.log("\n--- Notification table ---");
        console.table(tableCheck.rows);

        const migrationCheck = await client.query(`
            SELECT
                migration_name,
                finished_at,
                rolled_back_at
            FROM "_prisma_migrations"
            WHERE migration_name =
                '20261123075921_notification_idempotency';
        `);

        console.log("\n--- Migration history ---");
        console.table(migrationCheck.rows);

    } catch (error) {
        console.error("Diagnostic failed:", error.message);
    } finally {
        await client.end();
    }
}

checkDatabase();
