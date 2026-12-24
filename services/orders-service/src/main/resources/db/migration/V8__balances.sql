CREATE TABLE balances (
    user_id UUID NOT NULL,
    asset VARCHAR(16) NOT NULL,
    available NUMERIC(26,8) NOT NULL CHECK (available >= 0),
    reserved NUMERIC(26,8) NOT NULL DEFAULT 0 CHECK (reserved >= 0),
    PRIMARY KEY (user_id, asset)
);
CREATE TABLE requests (
    user_id UUID NOT NULL,
    request_key VARCHAR(100) NOT NULL,
    order_id UUID NOT NULL,
    PRIMARY KEY (user_id, request_key)
);
CREATE INDEX orders_recent ON orders(user_id, created_at DESC);
