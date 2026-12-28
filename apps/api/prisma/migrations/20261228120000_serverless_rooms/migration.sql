-- Goes up with every change to a room, so servers and screens know when their copy is old.
ALTER TABLE "rooms" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 0;

-- When each player's phone last reported in.
CREATE TABLE "presence" (
    "room_code" TEXT NOT NULL,
    "participant_id" TEXT NOT NULL,
    "seen_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "presence_pkey" PRIMARY KEY ("room_code","participant_id")
);

ALTER TABLE "presence" ADD CONSTRAINT "presence_room_code_fkey" FOREIGN KEY ("room_code") REFERENCES "rooms"("code") ON DELETE CASCADE ON UPDATE CASCADE;

-- Login attempts, counted across all servers.
CREATE TABLE "rate_limits" (
    "key" TEXT NOT NULL,
    "hits" INTEGER NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "rate_limits_pkey" PRIMARY KEY ("key")
);

-- Only the API reads these tables, as their owner. Row level security with no
-- policies keeps everyone else out, including Supabase's public keys.
ALTER TABLE "hosts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "host_sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "rooms" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "photos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "presence" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "rate_limits" ENABLE ROW LEVEL SECURITY;
