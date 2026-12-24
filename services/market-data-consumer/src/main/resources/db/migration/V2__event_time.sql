ALTER TABLE candles ADD COLUMN first_ts TIMESTAMPTZ, ADD COLUMN last_ts TIMESTAMPTZ;
UPDATE candles SET first_ts = bucket_start, last_ts = bucket_start;
