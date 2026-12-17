CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  pin_hash TEXT NOT NULL,
  role TEXT NOT NULL,
  photo_url TEXT,
  status TEXT NOT NULL DEFAULT 'En attente'
);

CREATE TABLE IF NOT EXISTS lines (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  price INTEGER NOT NULL DEFAULT 15000,
  schedules TEXT[]
);

CREATE TABLE IF NOT EXISTS cars (
  id SERIAL PRIMARY KEY,
  plate TEXT UNIQUE NOT NULL,
  capacity INTEGER NOT NULL,
  manager_id INTEGER REFERENCES users(id),
  driver_id INTEGER REFERENCES users(id),
  line_id INTEGER REFERENCES lines(id)
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id SERIAL PRIMARY KEY,
  subscriber_id INTEGER REFERENCES users(id),
  line_id INTEGER REFERENCES lines(id),
  car_id INTEGER REFERENCES cars(id),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  subscriber_id INTEGER REFERENCES users(id),
  amount INTEGER NOT NULL,
  mode TEXT NOT NOT NULL,
  manager_name TEXT,
  car_id INTEGER REFERENCES cars(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS scan_events (
  id SERIAL PRIMARY KEY,
  subscriber_id INTEGER REFERENCES users(id),
  car_id INTEGER REFERENCES cars(id),
  token_window TEXT NOT NOT NULL,
  result TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subscriber_id, car_id, token_window)
);
