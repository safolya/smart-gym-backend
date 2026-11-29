require("dotenv").config();

const { Client } = require("pg");

async function checkDuplicates() {
    const client = new Client({
        connectionString: process.env.TEST_DATABASE_URL,
    });

    try {
        await client.connect();

        const result = await client.query(`
            SELECT
                "userId",
                "gymId",
                COUNT(*) AS active_count
            FROM "Subscription"
            WHERE "status" = 'ACTIVE'
            GROUP BY "userId", "gymId"
            HAVING COUNT(*) > 1;
        `);

        console.log("Duplicate active subscriptions:");
        console.table(result.rows);
        console.log("Duplicate groups:", result.rows.length);

    } catch (error) {
        console.error(error.message);
    } finally {
        await client.end();
    }
}

checkDuplicates();