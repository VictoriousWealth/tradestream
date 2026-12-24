CREATE TABLE sessions (
    refresh_id UUID PRIMARY KEY,
    access_id UUID NOT NULL UNIQUE,
    user_id UUID NOT NULL REFERENCES users(id),
    expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX sessions_owner ON sessions(user_id);
CREATE INDEX sessions_expiry ON sessions(expires_at);
