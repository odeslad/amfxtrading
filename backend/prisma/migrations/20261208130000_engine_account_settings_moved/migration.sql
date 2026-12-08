-- Spec 092: From, Target and pairs live in the variant; pause and spread filter in the strategy.
ALTER TABLE "engine_account_settings"
    DROP COLUMN "fromHour",
    DROP COLUMN "target",
    DROP COLUMN "pauseFrom",
    DROP COLUMN "pauseTo",
    DROP COLUMN "spreadRatio",
    DROP COLUMN "spreadWindow",
    DROP COLUMN "pairsOff";
