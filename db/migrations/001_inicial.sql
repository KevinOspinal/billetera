-- Reglas de este esquema:
--   * El saldo nunca se guarda: se calcula desde el saldo inicial y los movimientos.
--   * Una transferencia es UNA fila, así que no cuenta como ingreso ni como gasto.
--   * Las deudas (tarjetas y préstamos) tienen saldo negativo.
--   * Las llaves compuestas con user_id impiden usar cuentas o categorías ajenas.

CREATE TABLE users (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  currency text NOT NULL DEFAULT 'COP' CHECK (currency IN ('COP', 'USD', 'EUR')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_user ON sessions (user_id);

CREATE TABLE login_attempts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL,
  attempted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_attempts_email ON login_attempts (email, attempted_at);

-- Cuánto vale una unidad de otra moneda en la moneda principal del usuario.
CREATE TABLE exchange_rates (
  user_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
  currency text NOT NULL CHECK (currency IN ('COP', 'USD', 'EUR')),
  rate numeric(18, 6) NOT NULL CHECK (rate > 0 AND rate <> 'NaN'),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, currency)
);

CREATE TABLE accounts (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  kind text NOT NULL CHECK (kind IN ('bank', 'savings', 'cash', 'credit', 'loan')),
  currency text NOT NULL CHECK (currency IN ('COP', 'USD', 'EUR')),
  opening_balance numeric(16, 2) NOT NULL DEFAULT 0 CHECK (opening_balance <> 'NaN'),
  -- La que aparece elegida al registrar un movimiento.
  is_primary boolean NOT NULL DEFAULT false,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
CREATE UNIQUE INDEX accounts_name ON accounts (user_id, lower(name)) WHERE archived_at IS NULL;
CREATE UNIQUE INDEX accounts_primary ON accounts (user_id) WHERE is_primary;

CREATE TABLE categories (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 30),
  kind text NOT NULL CHECK (kind IN ('income', 'expense')),
  icon text NOT NULL,
  tint smallint NOT NULL DEFAULT 0 CHECK (tint BETWEEN 0 AND 9),
  archived_at timestamptz,
  UNIQUE (id, user_id, kind)
);
CREATE UNIQUE INDEX categories_name ON categories (user_id, kind, lower(name)) WHERE archived_at IS NULL;

CREATE TABLE transactions (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('income', 'expense', 'transfer')),
  account_id integer NOT NULL,
  amount numeric(16, 2) NOT NULL CHECK (amount > 0 AND amount <> 'NaN'),
  -- Tasa a la moneda principal el día en que se registró.
  rate numeric(18, 6) NOT NULL DEFAULT 1 CHECK (rate > 0 AND rate <> 'NaN'),
  category_id integer,
  to_account_id integer,
  to_amount numeric(16, 2),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 120),
  occurred_on date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (account_id, user_id) REFERENCES accounts (id, user_id),
  FOREIGN KEY (to_account_id, user_id) REFERENCES accounts (id, user_id),
  FOREIGN KEY (category_id, user_id, kind) REFERENCES categories (id, user_id, kind),
  CONSTRAINT transactions_shape CHECK (
    CASE WHEN kind = 'transfer'
      THEN category_id IS NULL
        AND to_account_id IS NOT NULL AND to_account_id <> account_id
        AND to_amount IS NOT NULL AND to_amount > 0 AND to_amount <> 'NaN'
      ELSE category_id IS NOT NULL AND to_account_id IS NULL AND to_amount IS NULL
    END
  )
);
CREATE INDEX transactions_user_date ON transactions (user_id, occurred_on DESC, id DESC);
CREATE INDEX transactions_account ON transactions (account_id);
CREATE INDEX transactions_to_account ON transactions (to_account_id);
CREATE INDEX transactions_category ON transactions (category_id);

-- Un límite por categoría que se repite cada mes.
CREATE TABLE budgets (
  category_id integer PRIMARY KEY,
  user_id integer NOT NULL,
  kind text NOT NULL DEFAULT 'expense' CHECK (kind = 'expense'),
  amount numeric(16, 2) NOT NULL CHECK (amount > 0 AND amount <> 'NaN'),
  FOREIGN KEY (category_id, user_id, kind) REFERENCES categories (id, user_id, kind) ON DELETE CASCADE
);
CREATE INDEX budgets_user ON budgets (user_id);

CREATE VIEW account_balances AS
SELECT a.id AS account_id,
       a.user_id,
       a.opening_balance
         + COALESCE((SELECT SUM(CASE WHEN t.kind = 'income' THEN t.amount ELSE -t.amount END)
                       FROM transactions t WHERE t.account_id = a.id), 0)
         + COALESCE((SELECT SUM(t.to_amount) FROM transactions t WHERE t.to_account_id = a.id), 0) AS balance
  FROM accounts a;
