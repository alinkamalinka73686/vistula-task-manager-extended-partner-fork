# Vistula Task Manager Extended

- **Student ID:** 73795
- **Deployed application:** https://vistula-team-project-73795.github.io/vistula-task-manager-extended/
- **Statistics page:** https://vistula-team-project-73795.github.io/vistula-task-manager-extended/statistics.html
- **info.json:** https://vistula-team-project-73795.github.io/vistula-task-manager-extended/info.json

## Technologies
HTML, CSS, JavaScript, GitHub Pages, Supabase (PostgreSQL + REST API). No backend server.

## Database structure
Full SQL is in `database.sql`.

**categories**
| Column | Type | Notes |
|---|---|---|
| id | BIGINT | primary key, generated automatically |
| name | TEXT | required |

**tasks**
| Column | Type | Notes |
|---|---|---|
| id | BIGINT | primary key, generated automatically |
| title | TEXT | required |
| description | TEXT | optional |
| completed | BOOLEAN | default false |
| category_id | BIGINT | foreign key -> categories.id |

## Relationship between tasks and categories
One-to-many: one category can have many tasks and each task belongs to one category
It's implemented by the foreign key `tasks.category_id -> categories.id`.
Thanks to it, the REST API can return related data in one request: `tasks?select=*,categories(name)`.

## Example REST API requests
Base URL: `https://YOUR_PROJECT_ID.supabase.co/rest/v1` (headers `apikey` and `Authorization: Bearer <anon key>`)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/categories?select=*` | all categories |
| POST | `/categories` body `{"name":"University"}` | create a category |
| GET | `/tasks?select=*,categories(name)` | tasks with category names |
| GET | `/tasks?category_id=eq.1` | tasks of category 1 |
| GET | `/tasks?completed=eq.false` | incomplete tasks |
| PATCH | `/tasks?id=eq.1` body `{"category_id":2}` | update a task / change its category |

## Security
Only the public `anon` key is stored in `config.json`. Row Level Security is enabled on both
tables (demo policies in `database.sql`). No service role key or database password is published.


## Pull Requests
- Partner's Pull Request in my repository (statistics endpoint):LINK_TO_MERGED_PR_1
- My Pull Request in my partner's repository: LINK_TO_MERGED_PR_2