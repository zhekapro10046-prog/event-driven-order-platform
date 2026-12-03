# Event-Driven Order Platform

An event-driven order-processing demo. A NestJS API gateway accepts orders and products, while separate services handle identity, balances, order state and stock reservations.

## Architecture

| Component | Responsibility |
| --- | --- |
| API gateway | HTTP entry point, JWT validation, product image uploads to MinIO and Socket.IO order updates |
| Auth service | Users, sign-in and balance-based payment decisions |
| Order service | Order lifecycle, transactional outbox and timeout processing |
| Inventory service | Product catalog, stock reservations and stock release |

Each service with persistent business data has its own PostgreSQL database and Prisma client. RabbitMQ carries workflow events and Redis supports background jobs and caching. An order event triggers stock reservation, which in turn triggers the balance check. Payment success, payment failure and timeouts feed back into the order lifecycle.

## Local setup

Use Node.js 24, pnpm and Docker with the Compose plugin. The four NestJS applications are in backend/apps/.

From the repository root, copy .env.example to .env. Set the PostgreSQL and MinIO credentials, then start the infrastructure.

```sh
docker compose up -d
pnpm install --frozen-lockfile
```

Copy backend/.env.example to backend/.env. Set a private JWT_SECRET shared by the API gateway and auth service, and fill in the database URLs using the local PostgreSQL credentials from Compose.

| Variable | Local database |
| --- | --- |
| `AUTH_DATABASE_URL` | `localhost:5431/auth_db` |
| `ORDER_DATABASE_URL` | `localhost:5432/order_db` |
| `INVENTORY_DATABASE_URL` | `localhost:5433/inventory_db` |

For uploads, create the `products` bucket in the MinIO console on port 9001. Set `MINIO_ACCESS_KEY` and `MINIO_SECRET_KEY` in `backend/.env` to match your local MinIO account. The application defaults to `http://localhost:9000` and bucket `products`.

From `backend/`, install dependencies and prepare each database.

```sh
pnpm install --frozen-lockfile
pnpm exec prisma migrate deploy --config apps/auth-service/prisma.config.ts
pnpm exec prisma migrate deploy --config apps/order-service/prisma.config.ts
pnpm exec prisma migrate deploy --config apps/inventory-service/prisma.config.ts
pnpm exec prisma generate --config apps/auth-service/prisma.config.ts
pnpm exec prisma generate --config apps/order-service/prisma.config.ts
pnpm exec prisma generate --config apps/inventory-service/prisma.config.ts
```

Run each line in its own terminal from `backend/`.

```sh
pnpm exec nest start auth-service --watch
pnpm exec nest start order-service --watch
pnpm exec nest start inventory-service --watch
pnpm exec nest start api-gateway --watch
```

Open [gateway Swagger UI](http://localhost:3000/api/docs). The auth, order and inventory services use ports 3001, 3002 and 3003 by default.
