# Guía del scaffolding (`pnpm scaffold`)

Guía completa y concreta del CLI de scaffolding: qué hace, qué pasos corre, qué archivos genera y cómo agregar/quitar/pisar cosas en un proyecto nuevo.

Código fuente: `scripts/scaffold/index.mjs` (Node ≥ 20, **cero dependencias** — solo built-ins). Invocado desde la raíz con `pnpm scaffold`.

---

## 1. Qué hace `pnpm scaffold` en una frase

Copia el template a un directorio nuevo (sibling del template por defecto), excluye artefactos y estado, **renombra identidades** en el contenido de todos los archivos de texto, y opcionalmente instala dependencias, regenera el client de Prisma y crea un commit git inicial.

El resultado es un proyecto autónomo con su propio scope de paquetes, nombre de producto, nombre de DB y archivos despersonalizados. **No es un fork git del template** (no copia historial).

---

## 2. Opciones y flags

| Flag               | Valor                                 | Por defecto                        | Qué hace                                                 |
| ------------------ | ------------------------------------- | ---------------------------------- | -------------------------------------------------------- |
| `--name <slug>`    | `[a-z0-9]+(-[a-z0-9]+)*` (kebab-case) | `my-saas`                          | Nombre de proyecto, paquete root, directorio de DB.      |
| `--scope <scope>`  | `@named` (npm scope)                  | `@<name>`                          | Prefijo de todos los paquetes del workspace.             |
| `--display <name>` | texto libre                           | `<name>` en Title Case             | Nombre de producto visible en UI/mensajes.               |
| `--target <dir>`   | ruta absoluta o relativa              | `../<name>` (hermano del template) | Directorio destino.                                      |
| `--yes`            | —                                     | —                                  | No interactivo: usa defaults para lo no provisto.        |
| `--force`          | —                                     | off                                | Sobreescribe el target si ya existe (lo borra y recrea). |
| `--no-install`     | —                                     | off                                | Saltea `pnpm install` + `db:generate`.                   |
| `--no-git`         | —                                     | off                                | Saltea `git init` + commit inicial.                      |
| `--help` / `-h`    | —                                     | —                                  | Imprime la ayuda y sale.                                 |

Ejemplos:

```bash
pnpm scaffold                                        # interactivo (4 prompts)
pnpm scaffold --yes --name acme --scope @acme        # defaults para display/target
pnpm scaffold --yes --name acme-crm --display "Acme CRM" --target ../acme-crm
```

### 2.1 Derivaciones automáticas

| Entrada                             | Derivación                        | Ejemplo    |
| ----------------------------------- | --------------------------------- | ---------- |
| `--name acme-crm`                   | DB name = guiones → guiones bajos | `acme_crm` |
| `--name acme-crm` (sin `--display`) | Display = Title Case del slug     | `Acme Crm` |
| `--name acme` (sin `--scope`)       | Scope = `@<slug>`                 | `@acme`    |

> `slug` → nombre DB se usa también como nombre en la `DATABASE_URL` y en el mensaje _"createdb ..."_ de salida.

## 2.2 Flujo interactivo (solo si `stdin` es un TTY)

Si no se pasa `--yes` y el proceso corre en una terminal real, muestra 4 prompts consecutivos, con el valor por defecto entre `[]` y validación en cada uno:

```
Project name (kebab-case) [my-saas]:
Package scope [@my-saas]:
Display name [My SaaS]:
Target directory [../my-saas]:
```

- Presionar Enter acepta el default.
- Valor inválido → mensaje `Invalid value. Try something like: <fallback>` y vuelve a preguntar.
- `--name`/`--scope`/`--display`/`--target` provistos por flag **no se vuelven a preguntar** (se usan).
- **Nota importante**: si el `stdin` no es un TTY (p. ej. `|` pipe, redirección), los prompts se omiten y se usan los defaults (ver _Gotchas_). Para automatización usar `--yes`.

## 2.3 Validaciones y errores de entrada

| Inválido                                                 | Comportamiento                                                  |
| -------------------------------------------------------- | --------------------------------------------------------------- |
| `--name` con mayúsculas, espacios o guiones consecutivos | `error: invalid --name "..."` y salida `1`                      |
| `--scope` sin `@` o con caracteres prohibidos            | `error: invalid --scope "..."` y salida `1`                     |
| Target === template (raíz del repo)                      | `error: target directory must not be the template itself`       |
| Target **dentro** del template                           | `error: target directory must not be inside the template`       |
| Target ya existe y sin `--force`                         | `error: target "..." already exists. Use --force to overwrite.` |

La regla de oro del path: **no puedes scaffoldear encima del template ni dentro de él** (evita borrar el repo fuente).

---

## 3. Qué se copia y qué NO (antes del renombrado)

La copia recorre recursivamente el template con `collectFiles` y `shouldCopy`.

### 3.1 Directorios y objetos de copia excluidos

| Tipo        | Entradas                                                                                                                        |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Directorios | `.git`, `.next`, `.turbo`, `.turbo-cache`, `.vercel`, `.cache`, `node_modules`, `dist`, `out`, `coverage`, `build`, `generated` |
| Archivos    | `pnpm-lock.yaml`, `.DS_Store`, `Thumbs.db`                                                                                      |
| Env         | `.env` (exacto) y cualquier `.env.*` que **no** termine en `.example`                                                           |

**Consejo**: `.env.example` **sí** se copia (y se renombra), pero ningún `.env` real — el `.env` del destino lo creás vos (`cp apps/web/.env.example apps/web/.env`).

### 3.2 ¿Se copió el `.git`? No

Se borra `.git`, por eso el proyecto nuevo es un repo git propio. Por defecto el propio CLI corre `git init` y crea el commit inicial (ver §6.3). Si no querés git inicial, usá `--no-git`.

### 3.3 ¿Se copia el lockfile? No.

`pnpm-lock.yaml` se excluye a propósito: los nombres de paquete cambian (`@saas/web` → `@acme/web`), así el lockfile quedaría stale. El `pnpm install` posterior al scaffold lo regenera completo. Esto hace que el install del proyecto nuevo sea un poco más lento (resolve completa) pero correcto.

### 3.4 ¿Se copian las secciones "template-internal" del README? No.

El README del template mezcla **meta-documentación del template** (cómo clonar/regenerar el template, el TODO de `create-saas-base`) con **documentación del producto** (stack, estructura, deploy, env vars). Las secciones template-internal se marcan en el README con:

```
<!-- scaffold:strip -->
... contenido que NO se copia al proyecto nuevo ...
<!-- scaffold:strip-end -->
```

Antes del renombrado, `stripScaffoldOnly` elimina cualquier bloque entre esos markers (regex `<!--\s*scaffold:strip\s*-->…<!--\s*scaffold:strip-end\s*-->`, no-greedy, segura si un marker queda abierto). El proyecto clonado recibe un README limpio: solo las secciones de producto, ya renombradas, sin mención a scaffolding.

Actualmente se marcan: la intro del template, `## Scaffolding a new project` (con `### From a fresh GitHub clone` y el TODO npm) y la fila `pnpm scaffold` de la tabla Scripts.

---

## 4. El paso de renombrado (dentro de cada archivo)

Después de copiar, se recorre **todos** los archivos copiados y se reemplazan estas 4 cadenas **en este orden exacto** en el contenido de texto (los binarios se saltean — ver §4.2):

| Orden | Busca       | Reemplaza por                       |
| ----- | ----------- | ----------------------------------- |
| 1     | `@saas/`    | `<scope>/`                          |
| 2     | `saas-base` | `<slug>`                            |
| 3     | `saas_base` | `<dbName>` (slug con guiones bajos) |
| 4     | `SaaS Base` | `<display>`                         |

### 4.1 Ejemplo concreto de reemplazos

Con `--name acme-crm --scope @acme-crm --display "Acme CRM"`:

| Antes                                                     | Después                                  | Dónde aparece                        |
| --------------------------------------------------------- | ---------------------------------------- | ------------------------------------ |
| `"name": "saas-base"`                                     | `"name": "acme-crm"`                     | `package.json` raíz                  |
| `"@saas/web"`, `"@saas/db"`, ...                          | `"@acme-crm/web"`, `"@acme-crm/db"`, ... | todos los `package.json`             |
| `from "@saas/auth/server"`                                | `from "@acme-crm/auth/server"`           | todos los imports `.ts/.tsx`         |
| `"extends": "@saas/tsconfig/nextjs.json"`                 | `"@acme-crm/tsconfig/nextjs.json"`       | `tsconfig.json`                      |
| `import base from "@saas/eslint-config/base"`             | `"@acme-crm/eslint-config/base"`         | `eslint.config.mjs`                  |
| `postgresql://...@localhost:5432/saas_base?schema=public` | `.../acme_crm?schema=public`             | `apps/web/.env.example`              |
| `<span>SaaS Base</span>`                                  | `<span>Acme CRM</span>`                  | `site-header.tsx`, `site-footer.tsx` |
| `"title": "SaaS Base"`                                    | `"title": "Acme CRM"`                    | `en.json` / `es.json`                |
| `title: SaaS Base v0.1`                                   | `Acme CRM v0.1`                          | contenido MDX de news/docs           |
| `## Scaffolding a new project` (README)                   | _(se elimina, §3.4)_                     | `README.md`                          |

### 4.2 Archivos binarios

Detección: un archivo se trata como texto si **no contiene el byte `\0`** (`buffer.includes(0)`); si lo contiene, se omite del renombrado. O sea: PNG, JPG, ICO, WOFF, PDF, etc. no se tocan (es prácticamente imposible que contengan esas cadenas ASCII).

### 4.3 Auto-renombrado del propio CLI

`scripts/scaffold/index.mjs` también se copia y se renombra. Es decir: las reglas de reemplazo del script copiado pasan a buscar el **nuevo** scope/slug/db/display. Efecto práctico:

- El proyecto nuevo puede volver a hacer `pnpm scaffold` (su "template" es el proyecto donde está) y esa segunda copia renombrará `@acme-crm/`, `acme-crm`, `acme_crm` y "Acme CRM" con los valores de la segunda corrida.
- El mensaje del commit que genera (`feat: scaffold <slug> from saas-base`) en el clon se escribirá como... `feat: scaffold <nuevo> from acme-crm` (el literal `saas-base` del template original se renombró).

### 4.4 Orden de sustitución importa

Se aplica en el orden de la tabla. No hay tokens anidados entre sí (`@saas/`, `saas-base`, `saas_base`, `SaaS Base` son cadenas disjuntas), así que el orden es indiferente en la práctica — pero se mantiene para consistencia.

---

## 5. Resumen visual de un proyecto scaffold

```
acme-crm/                        ← mismo árbol que saas-base, firmado a tu nombre
├── apps/
│   └── web/                     @acme-crm/web
│       ├── .env.example         DATABASE_URL → acme_crm (SE COPIA Y RENOMBRA)
│       └── src/app/api/...      límites, auth, billing, notifications, orgs, settings, usage
├── packages/
│   ├── ai/                      @acme-crm/ai
│   ├── auth/                    @acme-crm/auth
│   ├── billing/                 @acme-crm/billing (+ limits.ts)
│   ├── db/                      @acme-crm/db (schema + migrations + seed)
│   ├── email/                   @acme-crm/email
│   ├── i18n/                    @acme-crm/i18n (en/es messages)
│   ├── notifications/           @acme-crm/notifications
│   ├── organizations/           @acme-crm/organizations
│   ├── ui/                      @acme-crm/ui (shadcn)
│   ├── utils/                   @acme-crm/utils
│   ├── eslint-config/           @acme-crm/eslint-config
│   ├── prettier-config/         @acme-crm/prettier-config
│   └── tsconfig/                @acme-crm/tsconfig
├── docs/                        (se clona también: ROADMAP/PROGRESS del template)
├── scripts/scaffold/index.mjs   (copiado y re-escrito a tu identidad; reusable)
├── .github/workflows/ci.yml     (lint + typecheck)
├── .husky/pre-commit            (lint-staged)
├── package.json                 (root script `scaffold`)
├── pnpm-workspace.yaml          ("apps/*", "packages/*" — se copia igual)
├── turbo.json, .npmrc, .prettierrc.mjs, eslint.config.mjs
└── .git/                        (solo si no usaste --no-git)
```

---

## 6. Post-copy: pasos que el CLI corre automáticamente

Después de copiar y renombrar:

### 6.1 `pnpm install` (por defecto)

Instala todo en el proyecto nuevo. Regenera `pnpm-lock.yaml` (ver §3.3) y dispara el `postinstall` del raíz.

### 6.2 `pnpm --filter <scope>/db run db:generate` (por defecto, tras install)

**Por qué es necesario**: pnpm puede dejar copias separadas de `@prisma/client` en el virtual store; el client generado por el `postinstall` puede quedar en una copia mientras otros consumidores resuelven otra. Esta llamada explícita garantiza que el client Prisma (tipos incluidos) quede generado y visible para todo el árbol de dependencias. Si saltás install con `--no-install`, corré este paso en tu proyecto nuevo cuando quieras:

```bash
pnpm --filter @acme-crm/db run db:generate
```

### 6.3 `git init` (por defecto)

Inicializa repo git en el target con rama `main` (`git init -b main`). Luego `git add -A` y un commit inicial:

```
[main (root-commit) <hash>] feat: scaffold acme-crm from saas-base
```

Con `--no-git` se omite todo el bloque git.

---

## 7. Post-scaffold: qué hace el usuario

El CLI imprime estas instrucciones al terminar (no las ejecuta):

```bash
cd ../acme-crm
cp apps/web/.env.example apps/web/.env    # copiar y completar
createdb acme_crm                          # crear DB Postgres (único paso manual)
pnpm dev                                   # http://localhost:3000
```

Para crear la DB también sirve `pnpm --filter @acme-crm/db run db:push`, pero como el esquema ya existe en migraciones deja que las SQL iniciales del template se apliquen:

```bash
createdb acme_crm                              # crear la DB (único paso manual)
pnpm --filter @acme-crm/db run db:migrate dev  # aplicar las migraciones copiadas
```

Nota: el commit inicial del scaffold solo contiene código/migraciones, **no** `.env` (está en `.gitignore`).

---

## 8. Comandos de vida útil del proyecto (los que sí corre el usuario)

| Comando (en `acme-crm/`)                                       | Utilidad                                                     |
| -------------------------------------------------------------- | ------------------------------------------------------------ |
| `pnpm dev`                                                     | Dev del web en `:3000`.                                      |
| `pnpm build` / `pnpm typecheck` / `pnpm lint`                  | Check de todo el monorepo (Turborepo).                       |
| `pnpm --filter @acme-crm/db run db:migrate --name <migration>` | Nueva migración.                                             |
| `pnpm --filter @acme-crm/db run db:seed`                       | Seed: crea `NotificationPreference` para todos los usuarios. |
| `pnpm --filter @acme-crm/db run db:studio`                     | Prisma Studio.                                               |
| `pnpm scaffold --force`                                        | Reemplazar identidad/estructura desde el template (ver §9).  |
| `pnpm --filter @acme-crm/web build`                            | Build del web.                                               |

---

## 9. Cómo pisar (modificar) un proyecto ya scaffold

### 9.1 Re-scaffold completo (pisar todo)

Si ya generaste `acme-crm` y querés volver a empezar desde el template **con otros valores**:

```bash
pnpm scaffold --yes --name acme-v2 --scope @acme-v2 --display "Acme V2" --target ../acme-v2
```

- No toca el anterior (usa un nuevo target).
- Para sobrescribir el mismo directorio:

```bash
pnpm scaffold --yes --name acme --target ../acme --force
```

⚠️ `--force` **borra recursivamente** el target existente y lo recrea desde el template: pierde todo lo que no se pueda regenerar (código, config, docs del proyecto). El `.env` real y la carpeta de git se pierden también — asegurate de tenerlo **commiteado en otro lado o con backup** antes.

### 9.2 Re-scaffold dentro del propio proyecto

Como `scripts/scaffold/index.mjs` se renombra a tu identidad (§4.3), podés entrar a `acme-crm/` y correr `pnpm scaffold` ahí: su "template" será `acme-crm`, y re-bautizará los valores de acme-crm a los nuevos. Definí el target fuera de él (no puede estar dentro ni ser él mismo).

### 9.3 Pisar solo parte (cambios dirigidos)

No hace falta re-escalar todo si solo querés ajustar ciertas cosas:

| Querés...                                            | Cómo                                                                                                                                    |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Cambiar el scope a mano                              | Renombrar `@acme-crm` → `@nuevo` en todos los `.ts/.tsx/.json/.mjs` del repo (hay cientos de imports: mejor usar el CLI con `--force`). |
| Cambiar el nombre/display visible                    | Editar `packages/i18n/src/messages/{en,es}.json` (título, taglines) y `site-header.tsx`/`site-footer.tsx`.                              |
| Otra `DATABASE_URL`                                  | Solo `apps/web/.env` (el `.env.example` queda como plantilla).                                                                          |
| Quitar docs del template (ROADMAP/PROGRESS/SCAFFOLD) | Borrar `docs/` del proyecto nuevo.                                                                                                      |
| Ajustar features encendidas                          | `apps/web/src/config/features.ts` (ej. `docs`/`news`/`organizations` a `false`).                                                        |

---

## 10. Cómo agregar cosas

### 10.1 Conectar una feature existente a los límites

Según la filosofía del template: **modificás el paquete existente** (límites ya exportados) y agregás el consumo donde corresponde. Ejemplo (chat consume `aiCredits`):

1. En `packages/billing/src/limits.ts` ya está todo (`consumeUsage`, `getUsage`, `addCredits`).
2. En `apps/web/src/app/api/chat/route.ts`, antes de `streamChat`, hacer:

```ts
await consumeUsage(user.id, "aiCredits", 1); // lanza LimitExceededError
```

La ruta ya usa `requireUser`, así que `user.id` viene de la sesión autenticada.

### 10.2 Agregar un paquete nuevo

Patrón usado en todo el repo (`packages/<nombre>/`):

1. `package.json` con `"name": "@<scope>/<nombre>"` y `exports` con subpaths (ej. `"./*": "./src/*.ts"`); extends de `@<scope>/tsconfig/node.json` (o `nextjs.json` si interviene Next), `eslint.config.mjs`.
2. Declarar la dep en el consumidor (`apps/web` o paquete que lo use) — pnpm strict hoisting exige dependencias directas explícitas.
3. Si el paquete embebe JSX: archivos con `.tsx`, y `react`/`react-dom`/`@types/react` como devDeps (ver `@saas/email`, `@saas/notifications`).
4. Feature flag en `apps/web/src/config/features.ts` + nav/route gate con `requireFeature`.

### 10.3 Agregar un modelo nuevo a la base de datos

```bash
pnpm --filter @acme-crm/db run db:migrate --name add_my_model
```

La migración queda en el árbol `packages/db/prisma/migrations/` y se copia/renombra correctamente en el próximo scaffold.

### 10.4 Quitar features

- **Quitar una página**: borrá el archivo de ruta en `apps/web/src/app/...` y el enlace del nav en el layout/site-header.
- **Apagar sin borrar**: poné el flag a `false` en `features.ts` — el nav lo oculta y `requireFeature` responde 404.
- **Quitar un paquete entero** (ej. `email`): borrá `packages/email/`, quitá la dependencia de `package.json` de quien lo usaba y sacá los imports (ej. en `webhooks.ts` si enviaba facturas).

---

## 11. Gotchas / notas importantes (vividas en el repo)

1. **Prompt interactivo vs pipe**: los prompts solo se muestran en TTY real; vía pipe/CI no se preguntan y se usan defaults — usa `--yes` para automatización.
2. **Windows `git`**: el commit root usa `spawnSync("git")` con `shell: false` para que el mensaje con espacios no se parta (la shell de Windows es `cmd.exe`). `pnpm` sí requiere shell porque es un `pnpm.cmd`.
3. **`postinstall` no alcanza para el client Prisma**: el CLI corre `db:generate` explícito porque pnpm puede dejar copias separadas de `@prisma/client` en el virtual store y el generado del `postinstall` podría no quedar visible para todos los consumidores.
4. **No edites `pnpm-lock.yaml` del clon**: si el install falla, borrá `node_modules` + lock y reinstalá.
5. **El target no puede ser el template ni estar dentro de él** (§2.3) — crear de todas formas el directorio de base de datos correspondiente (ej. `createdb acme_crm`).
6. **`generated/`, `dist/`, `out/` se excluyen**: si el template tiene carpetas de build, no se copian (bien) y se regeneran.
7. **Contenido visible**: apps/web incluye MDX de noticias/docs, iconos, footer con `display`; todo se renombra a tu producto. Revisá el contenido de ejemplo antes de publicar.
8. **README del clon**: las secciones template-internal se eliminan con markers (§3.4). Si agregás una sección al README que describa el template o el scaffold, envollvela en `<!-- scaffold:strip -->…<!-- scaffold:strip-end -->`, y si es de producto, no menciones scaffolding.

---

## 12. Referencia rápida — preguntas frecuentes

| Pregunta                                  | Respuesta                                                                                                  |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| ¿El clon trae historial git?              | No. Solo el commit inicial (`feat: scaffold <slug> from saas-base`) si no usas `--no-git`.                 |
| ¿Qué pasa si el target ya existe?         | Error salvo `--force`, que lo borra y recrea.                                                              |
| ¿Se copia el `.env`?                      | No; solo `.env.example` (renombrado). Lo crea el usuario.                                                  |
| ¿Se copia el lockfile?                    | No; se regenera con el install.                                                                            |
| ¿El client Prisma queda generado?         | Sí, por el `db:generate` explícito (§6.2).                                                                 |
| ¿Puedo re-scaffoldear el propio proyecto? | Sí (§9.2) — el CLI copiado se renombra a tu identidad y puede volver a servir de template.                 |
| ¿Cómo agrego una feature real?            | Modo §10: consumir `limits.ts`, paquete nuevo, modelo nuevo, feature flag.                                 |
| ¿Dónde va la marca?                       | `packages/i18n/src/messages`, `site-header/footer`, contenido MDX.                                         |
| ¿El web se llama `@<scope>/web`?          | Sí, todos los paquetes `@<scope>/*`.                                                                       |
| ¿El README del clon menciona el scaffold? | No — las secciones template-internal se eliminan con markers (§3.4). El clon recibe un README de producto. |

---

## 13. Historia/versión

- Fase 12 del roadmap. Commit: `feat(features): add usage limits, onboarding and scaffolding CLI` (22fa050).
