CREATE TABLE marks (
    ticker VARCHAR(16) PRIMARY KEY,
    price NUMERIC(18,6) NOT NULL CHECK (price > 0),
    executed_at TIMESTAMPTZ NOT NULL
);
