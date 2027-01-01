# BlockPost

Web aplikacija za pisanje i čitanje blogova nad MongoDB bazom. Blog je niz blokova (naslovi, paragrafi, liste, tabele, kod, slike) sačuvan u jednom dokumentu. Registrovani korisnici pišu blogove u blok-editoru i reaguju emoji-jima, a administrator moderira sadržaj i vidi statistiku.

Stack: Angular, NestJS, MongoDB 7 (replica set sa jednim čvorom), Docker Compose.

## Struktura

```
apps/backend     NestJS API (zvanični mongodb drajver)
apps/frontend    Angular aplikacija
packages/shared  zajednički tipovi, konstante i normalizeEmoji
```

## Pokretanje (Docker)

```
cp .env.example .env
```

U `.env` postaviti `ADMIN_PASSWORD` (u produkciji `change-me` nije dozvoljen), pa:

```
docker compose up -d --build
```

Aplikacija je na `http://localhost:8080` (port se menja sa `FRONTEND_PORT`). Na hostu je izložen samo frontend; `/api` proxy-uje nginx. Podaci su u volumenu `blog_mongo_data`.

## Razvoj

Mongo na `127.0.0.1:27017`:

```
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d mongo
cp .env.local.example .env.local
npm ci
npm run build -w @blog/shared
npm run start:dev -w @blog/backend
npm start -w @blog/frontend   # http://localhost:4200, /api ide preko proxy.conf.json
```

## Promenljive okruženja

| Promenljiva           | Opis                                                       | Podrazumevano (Docker)                      |
| --------------------- | ---------------------------------------------------------- | ------------------------------------------- |
| `MONGO_URI`           | konekcija na Mongo (u Dockeru je fiksna)                   | `mongodb://mongo:27017/blog?replicaSet=rs0` |
| `MONGO_DB`            | ime baze                                                   | `blog`                                      |
| `PORT`                | port API-ja                                                | `3000`                                      |
| `NODE_ENV`            | `production` ili `development`                             | `production`                                |
| `COOKIE_SECURE`       | `true` kad se servira preko HTTPS-a                        | `false`                                     |
| `SESSION_TTL_DAYS`    | trajanje sesije u danima                                   | `7`                                         |
| `ADMIN_USERNAME`      | korisničko ime prvog admina                                | `admin`                                     |
| `ADMIN_PASSWORD`      | lozinka prvog admina; u produkciji ne sme biti `change-me` | `change-me`                                 |
| `REGISTER_RATE_LIMIT` | najviše registracija po IP adresi na sat                   | `5`                                         |
| `ALLOWED_ORIGINS`     | dozvoljeni CORS izvori, odvojeni zarezom                   | `http://localhost:8080`                     |
| `TRUST_PROXY`         | broj proxy-ja ispred API-ja (`0` bez proxy-ja)             | `1`                                         |
| `FRONTEND_PORT`       | port frontenda na hostu                                    | `8080`                                      |

## Testovi

```
npm run build
npm run lint
npm test
npm run test:integration
```

`npm test` pokreće unit testove (zahteva izgrađen `@blog/shared`, što radi `npm run build`). `npm run test:integration` traži Mongo na `127.0.0.1:27017` (dev override iz odeljka Razvoj), koristi isključivo bazu `blog_test` i briše je pri svakom pokretanju. Pokretanje sa drugom bazom (`MONGO_DB`) se odbija.

CI (`.github/workflows/ci.yml`) na push u `main` i pull request radi: `npm ci`, build `@blog/shared`, lint, build, unit testovi i integracioni testovi nad Mongo replica setom iz compose-a.
