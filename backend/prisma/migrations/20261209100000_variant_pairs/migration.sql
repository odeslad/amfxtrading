-- Spec 094: a variant keeps one list of the pairs it trades, with no broker.
ALTER TABLE "strategy_variants" ADD COLUMN "pairs" JSONB NOT NULL DEFAULT '[]';

-- The 21 crosses minus the pairs off of the deciding broker: the account that is on and uses
-- the variant, else any account using it, else every broker the variant listed.
WITH "crosses"("pair") AS (
    VALUES ('AUDCAD'), ('AUDJPY'), ('AUDNZD'), ('AUDUSD'), ('CADJPY'), ('EURAUD'), ('EURCAD'),
           ('EURGBP'), ('EURJPY'), ('EURNZD'), ('EURUSD'), ('GBPAUD'), ('GBPCAD'), ('GBPJPY'),
           ('GBPNZD'), ('GBPUSD'), ('NZDCAD'), ('NZDJPY'), ('NZDUSD'), ('USDCAD'), ('USDJPY')
),
"deciders" AS (
    SELECT v."id",
           (SELECT a."broker" FROM "engine_account_settings" a
             WHERE a."variantId" = v."id" ORDER BY a."on" DESC, a."broker" LIMIT 1) AS "broker"
      FROM "strategy_variants" v
),
"off" AS (
    SELECT d."id", UPPER(LEFT(p, 6)) AS "pair"
      FROM "deciders" d
      JOIN "strategy_variants" v ON v."id" = d."id"
      CROSS JOIN LATERAL jsonb_each(v."pairsOff") AS e("broker", "list")
      CROSS JOIN LATERAL jsonb_array_elements_text(e."list") AS p
     WHERE jsonb_typeof(e."list") = 'array' AND (d."broker" IS NULL OR e."broker" = d."broker")
)
UPDATE "strategy_variants" v
   SET "pairs" = COALESCE((
       SELECT jsonb_agg(c."pair" ORDER BY c."pair")
         FROM "crosses" c
        WHERE NOT EXISTS (SELECT 1 FROM "off" o WHERE o."id" = v."id" AND o."pair" = c."pair")
   ), '[]');
