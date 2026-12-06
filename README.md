# Vistula Task Manager Extended

Practical Assignment – Advanced Task Manager & Team Collaboration
Course: Team Project – IT, Vistula University

**Student ID:** 74363
**GitHub:** [vistula-team-project-74363](https://github.com/vistula-team-project-74363)

## Links

- Deployed application: https://vistula-team-project-74363.github.io/vistula-task-manager-extended/
- Statistics page: https://vistula-team-project-74363.github.io/vistula-task-manager-extended/statistics.html
- Application info: https://vistula-team-project-74363.github.io/vistula-task-manager-extended/info.json

## Technologies

HTML, CSS, JavaScript (`fetch()`), GitHub Pages, Supabase (PostgreSQL) and the Supabase REST API. No separate backend server.

## Features

- Display, create, edit, delete tasks and mark them as completed / incomplete
- Display categories and create new categories
- Assign a category to a task and change the category of an existing task
- Show the category name next to each task
- Filter tasks by category and by completion status (filters can be combined, e.g. only incomplete tasks in *University*)
- All data is stored in Supabase and remains after refreshing the page

## Database structure

The SQL that creates the tables, security policies and sample data is in [`database.sql`](database.sql).

### Table `categories`

| Column | Type   | Description |
|--------|--------|-------------|
| id     | BIGINT | Primary key, generated automatically |
| name   | TEXT   | Category name, required |

### Table `tasks`

| Column      | Type    | Description |
|-------------|---------|-------------|
| id          | BIGINT  | Primary key, generated automatically |
| title       | TEXT    | Required |
| description | TEXT    | Optional |
| completed   | BOOLEAN | Default `false` |
| category_id | BIGINT  | Foreign key referencing `categories.id` |

### Relationship between tasks and categories

This is a **one-to-many** relationship: one category can contain many tasks, and each task belongs to one category.
The link is the foreign key `tasks.category_id → categories.id`. The database will not accept a `category_id` that does not exist in `categories`.
If a category is deleted, `on delete set null` keeps its tasks and sets their `category_id` to `NULL`.

### Security (Row Level Security)

RLS is enabled on both tables. Policies allow the public (anon) key to read and create categories, and to read, create, update and delete tasks in this demonstration database. Only the public publishable key is used in `config.json`; no secret key or database password is published.

## Example REST API requests

Base URL: `https://jvcvchhocorfilulircr.supabase.co/rest/v1`
Every request sends the header `apikey: <publishable key>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/categories?select=*` | Retrieve all categories |
| POST   | `/categories` | Create a category |
| GET    | `/tasks?select=*,categories(name)` | Retrieve tasks together with category names |
| GET    | `/tasks?category_id=eq.1` | Retrieve tasks from category 1 (University) |
| GET    | `/tasks?completed=eq.false` | Retrieve incomplete tasks |
| PATCH  | `/tasks?id=eq.1` | Update a task, including its category |
| POST   | `/tasks` | Create a task |
| DELETE | `/tasks?id=eq.1` | Delete a task |

Example – create a category:

```http
POST /rest/v1/categories
Content-Type: application/json

{ "name": "Hobby" }
```

Example – move task 1 to the *Work* category (id 2):

```http
PATCH /rest/v1/tasks?id=eq.1
Content-Type: application/json

{ "category_id": 2 }
```

Example response of `GET /tasks?select=*,categories(name)`:

```json
[
  {
    "id": 1,
    "title": "Finish Task Manager",
    "description": "Advanced assignment for Team Project IT",
    "completed": false,
    "category_id": 1,
    "categories": { "name": "University" }
  }
]
```

## Project files

| File | Purpose |
|------|---------|
| `index.html` | Main Task Manager page |
| `app.js` | Application logic and REST API calls |
| `style.css` | Styling |
| `config.json` | Public Supabase configuration |
| `info.json` | Application information (student ID, name, version) |
| `database.sql` | SQL for tables, relationship, RLS policies and sample data |
| `statistics.html` | Statistics page, added by my partner through a Pull Request |

## Team collaboration (Pull Requests)

- Pull Request merged into my repository (statistics page by my partner): _link to be added_
- My Pull Request merged into my partner's repository: _link to be added_
