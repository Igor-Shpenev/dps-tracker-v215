-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "telegram_id" TEXT,
    "username" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT,
    "avatar_url" TEXT,
    "level" INTEGER NOT NULL DEFAULT 1,
    "total_xp" INTEGER NOT NULL DEFAULT 0,
    "current_xp" INTEGER NOT NULL DEFAULT 0,
    "rank" TEXT NOT NULL DEFAULT 'Новичок',
    "reliability_score" INTEGER NOT NULL DEFAULT 50,
    "language" TEXT NOT NULL DEFAULT 'ru',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);
INSERT INTO "new_users" ("avatar_url", "created_at", "current_xp", "first_name", "id", "last_name", "level", "rank", "reliability_score", "telegram_id", "total_xp", "updated_at", "username") SELECT "avatar_url", "created_at", "current_xp", "first_name", "id", "last_name", "level", "rank", "reliability_score", "telegram_id", "total_xp", "updated_at", "username" FROM "users";
DROP TABLE "users";
ALTER TABLE "new_users" RENAME TO "users";
CREATE UNIQUE INDEX "users_telegram_id_key" ON "users"("telegram_id");
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
CREATE INDEX "users_username_idx" ON "users"("username");
CREATE INDEX "users_telegram_id_idx" ON "users"("telegram_id");
CREATE INDEX "users_total_xp_idx" ON "users"("total_xp");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
