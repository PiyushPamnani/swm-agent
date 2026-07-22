import "dotenv/config";
import { migrateOrderDb, orderDb } from "./lib/orderDb";

migrateOrderDb()
  .then(() => {
    console.log("✅ Database migration complete.");
  })
  .catch((err) => {
    console.error("❌ Database migration failed:", err);
    process.exitCode = 1;
  })
  .finally(() => orderDb.end());
