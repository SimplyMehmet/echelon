.DEFAULT_GOAL = local

local:
	COMPOSE_FILE=infra/compose.yml docker compose up --build --force-recreate

deploy:
	docker compose -f infra/compose.yml --env-file ./.env up --build --force-recreate -d

