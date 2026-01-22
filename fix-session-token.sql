-- Make the session.token column nullable for better-auth v0.5.x compatibility
-- The library now uses the session id as the token, so the token field should be optional
DO $$
BEGIN
  -- Check if the column is currently NOT NULL
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'session'
      AND column_name = 'token'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE "session" ALTER COLUMN "token" DROP NOT NULL;
    RAISE NOTICE 'token column made nullable successfully';
  ELSE
    RAISE NOTICE 'token column is already nullable';
  END IF;
END $$;
