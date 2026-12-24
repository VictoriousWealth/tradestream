-- V1-only installations may have rows before V2 makes topic mandatory.
DO $$
BEGIN
  IF to_regclass('processed_messages') IS NOT NULL THEN
    ALTER TABLE processed_messages ADD COLUMN IF NOT EXISTS topic varchar(200);
    UPDATE processed_messages SET topic='order.placed.v1' WHERE topic IS NULL;
  END IF;
END $$;
