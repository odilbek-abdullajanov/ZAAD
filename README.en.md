# ZAAD · Online Dasturxon

[O‘zbekcha](README.md) · [Contributing](CONTRIBUTING.md)

ZAAD lets restaurants publish QR menus, manage orders and coordinate kitchen staff. A single installation can serve multiple restaurants. Each restaurant has its own menu, staff dashboard and Telegram bot.

## Find the right component

| Task | Source | Local port |
| --- | --- | --- |
| Browse a menu as a guest | [Customer app](frontend/customer) | 5174 |
| Manage orders and kitchen tickets | [Restaurant dashboard](frontend/admin) | 5173 |
| Manage restaurants across the platform | [Platform dashboard](frontend/super_admin) | 5180 |
| Edit the public website | [Landing page](frontend/landing) | 5175 |
| Inspect API routes and database migrations | [FastAPI service](backend) | 8000 |
| Work on Telegram integration | [Bot runner](bot_runner) | — |

## Run a local development instance

Install Git, Docker with Compose v2, and Node.js with npm. Start Docker before running these commands.

~~~sh
git clone https://github.com/odilbek-abdullajanov/ZAAD.git
cd ZAAD
~~~

Copy [.env.example](.env.example) to a new file named `.env` in the repository root. Keep any existing local configuration. Set your own development values for `POSTGRES_PASSWORD`, `JWT_SECRET_KEY` and `SUPER_ADMIN_PASSWORD`. Use a URL-safe database password because Compose embeds it in a connection string. Use test credentials for external services.

From the repository root, start the API and its PostgreSQL and Redis dependencies.

~~~sh
docker compose config --quiet
docker compose up -d --build postgres redis backend
docker compose exec backend alembic upgrade head
docker compose ps
~~~

Open [the API documentation](http://localhost:8000/docs). If the API is unavailable, check `docker compose logs --tail 60 backend`. Check for port conflicts on 5432, 6379 and 8000 before restarting.

In a separate terminal, start one frontend. For example, to work on the guest menu, run these commands from the repository root.

~~~sh
cd frontend/customer
npm install
npm run dev
~~~

Open the URL printed by Vite. A restaurant-specific menu needs a restaurant and menu data in your local database. To work on another interface, use its directory from the table above.

For Telegram development, configure a dedicated test bot and run `docker compose up -d --build bot_runner` from the root. Never connect a local runner to a live restaurant bot.

Stop Vite with Ctrl+C. From the repository root, run `docker compose down` to stop the services while retaining named data volumes.

## License

ZAAD is proprietary. See the [original ownership notice](README.md). No open-source license has been granted.
