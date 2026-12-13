---
title: "Single-host notes"
summary: "Handle private notes with one application process and a local database file."
section: "stacks"
topic: "Self-hosted applications"
tech: ["flask", "sqlite"]
---

## Components and data flow

**Browser → Flask → SQLite.** The browser sends an HTTP request. Flask validates the request, opens the database file on the same host, and runs the SQL. Flask then sends a JSON response back to the caller. The API below exposes a health check and lets you create a note and retrieve it by ID.

Read the [API fundamentals](/fundamentals/apis/), [database fundamentals](/fundamentals/databases/), and the [Flask](/technologies/flask/) and [SQLite](/technologies/sqlite/) profiles for the roles of each component.

## Integration order

1. Create the database and define record identifiers.
2. Configure the application’s database driver and test one parameterized read.
3. Implement the operation for private notes and test its failure path.

## <span data-implementation-step="1"></span>Prepare a local project

<div class="callout">
<strong>Before you begin</strong>

Use Python 3.10 or newer with `sqlite3` and create a new writable project directory. Follow the Flask profile's quick start to create and activate a virtual environment and install Flask. Have `curl` available for checking the responses. On Windows, use `curl.exe` if PowerShell resolves `curl` to a different command.

</div>

Save the example below as `app.py`. It uses Flask's instance directory, which is `instance/` beside `app.py` in this layout. The database lives at `instance/notes.sqlite3`. Keep that directory writable by the application user and outside any folder served as public assets. Use sample data on localhost for this exercise. The endpoints do not require authentication.

## <span data-implementation-step="2"></span>Implement the notes API

The `/health` route reuses the Flask quick start. The database operations follow the [Python and SQLite guide](/guides/python-sqlite/) by binding values to `?` placeholders and closing connections after use.

```python
import sqlite3
from contextlib import closing
from pathlib import Path

from flask import Flask, request

app = Flask(__name__)
database = Path(app.instance_path) / "notes.sqlite3"


@app.cli.command("init-db")
def init_db():
    database.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(database)) as db, db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS notes (
                id INTEGER PRIMARY KEY,
                title TEXT NOT NULL
            )
        """)
    print("Database ready.")


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/notes")
def create_note():
    data = request.get_json(silent=True)
    title = data.get("title") if isinstance(data, dict) else None
    if not isinstance(title, str) or not 1 <= len(title.strip()) <= 100:
        return {"error": "title must be 1 to 100 characters"}, 400

    title = title.strip()
    with closing(sqlite3.connect(database)) as db, db:
        cursor = db.execute("INSERT INTO notes (title) VALUES (?)", (title,))
        note_id = cursor.lastrowid
    return {"id": note_id, "title": title}, 201


@app.get("/notes/<int:note_id>")
def get_note(note_id):
    if not 1 <= note_id <= 2**63 - 1:
        return {"error": "note not found"}, 404
    with closing(sqlite3.connect(database)) as db:
        row = db.execute(
            "SELECT id, title FROM notes WHERE id = ?", (note_id,)
        ).fetchone()
    if row is None:
        return {"error": "note not found"}, 404
    return {"id": row[0], "title": row[1]}
```

The initialization command creates the table if it is missing and leaves existing rows in place. A successful write commits before Flask returns `201`. If an exception interrupts the write transaction, the connection context rolls it back. Both route handlers close their database connection when the query is finished. The health check confirms Flask responds and does not query SQLite.

## <span data-implementation-step="3"></span>Run and verify locally

From the project directory, initialize twice and then start Flask. Both initialization runs should print `Database ready.`.

```text
python -m flask --app app init-db
python -m flask --app app init-db
python -m flask --app app run --host 127.0.0.1
```

In the same directory, save `{"title":"Atlas"}` to `note.json` and `{"title":" "}` to `invalid.json`. In a second terminal, run these commands. On an empty database, the first note has ID `1`. If you already used the database, substitute the ID returned by the create request.

```text
curl -i http://127.0.0.1:5000/health
curl -i -H "Content-Type: application/json" --data-binary "@note.json" http://127.0.0.1:5000/notes
curl -i http://127.0.0.1:5000/notes/1
curl -i -H "Content-Type: application/json" --data-binary "@invalid.json" http://127.0.0.1:5000/notes
curl -i http://127.0.0.1:5000/notes/999
```

In that order, expect:

1. `200 OK` with `{"ok":true}`.
2. `201 Created` with `{"id":1,"title":"Atlas"}`.
3. `200 OK` with the same note.
4. `400 Bad Request` with `{"error":"title must be 1 to 100 characters"}`.
5. `404 Not Found` with `{"error":"note not found"}` if ID `999` is unused.

Stop Flask with Ctrl+C, run `init-db` again, and restart Flask from the same directory. Retrieving the created ID should still return `200` and the same note.

## Tested environment

<dl class="article-verification">
<dt>Tested versions</dt>
<dd>Windows, Python 3.10.6, Flask 3.1.3, and SQLite 3.37.2. Flask was installed in a fresh virtual environment with <code>python -m pip install Flask==3.1.3</code>.</dd>
<dt>Outcomes</dt>
<dd>Initialization succeeded twice. The documented curl commands returned <code>200</code> for health, <code>201</code> for creation, <code>200</code> for retrieval, <code>400</code> for a blank title, and <code>404</code> for a missing ID, with the documented JSON bodies. The saved note still returned <code>200</code> after another initialization and a server restart.</dd>
<dt>Earlier checks</dt>
<dd>Flask 2.2.2 returned <code>400</code> for non-string titles, a JSON array, and malformed JSON, and <code>404</code> for an out-of-range ID.</dd>
<dt>Scope</dt>
<dd>A local Flask server and temporary project storage. Deployment checks are listed under <a href="#production-readiness">Production readiness</a>.</dd>
</dl>

## <span data-implementation-step="4"></span>Connect a browser to the API

Save this example as `static/notes.html` beside `app.py` and open `http://127.0.0.1:5000/static/notes.html` with Flask running. Flask serves the HTML and the API at the same origin, meaning the scheme, host, and port match. The browser can use relative URLs such as `/notes` in that setup. [Flask static files](https://flask.palletsprojects.com/en/stable/quickstart/#static-files)

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Single-host notes</title>
<h1>Single-host notes</h1>

<form id="create">
  <label for="title">Note title</label>
  <input id="title">
  <button>Save note</button>
</form>

<form id="retrieve">
  <label for="note-id">Note ID</label>
  <input id="note-id" inputmode="numeric">
  <button>Find note</button>
</form>

<p id="status" role="status">Create a note or look one up by ID.</p>
<p id="result" hidden></p>

<script>
  const title = document.querySelector("#title");
  const id = document.querySelector("#note-id");
  const status = document.querySelector("#status");
  const result = document.querySelector("#result");
  const buttons = document.querySelectorAll("form button");

  function clearResult() {
    result.hidden = true;
    result.textContent = "";
  }

  async function requestNote(url, options) {
    const saving = options?.method === "POST";
    clearResult();
    status.textContent = saving ? "Saving…" : "Looking up…";
    buttons.forEach(button => { button.disabled = true; });

    try {
      let response;
      try {
        response = await fetch(url, options);
      } catch {
        status.textContent = "Cannot reach the API. Check Flask and try again.";
        return;
      }

      const body = await response.json().catch(() => null);
      if (!saving && response.status === 404) {
        status.textContent = "No note found for that ID.";
      } else if (!response.ok) {
        status.textContent = body?.error ?? ("Request failed (HTTP " + response.status + ").");
      } else if (typeof body?.title !== "string" || typeof body.id !== "number") {
        status.textContent = "The API returned an unexpected response.";
      } else {
        status.textContent = saving ? "Note saved." : "Note found.";
        result.textContent = "#" + body.id + ": " + body.title;
        result.hidden = false;
        if (saving) {
          id.value = String(body.id);
          title.value = "";
        }
      }
    } finally {
      buttons.forEach(button => { button.disabled = false; });
    }
  }

  document.querySelector("#create").addEventListener("submit", event => {
    event.preventDefault();
    const value = title.value.trim();
    if (!value || Array.from(value).length > 100) {
      clearResult();
      status.textContent = "Enter a title with 1 to 100 characters.";
      return;
    }
    requestNote("/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: value })
    });
  });

  document.querySelector("#retrieve").addEventListener("submit", event => {
    event.preventDefault();
    const value = id.value.trim();
    if (!/^[1-9][0-9]*$/.test(value)) {
      clearResult();
      status.textContent = "Enter a positive whole-number note ID.";
      return;
    }
    requestNote("/notes/" + encodeURIComponent(value), { cache: "no-store" });
  });
</script>
</html>
```

Use the saved ID to look up the note. After reloading the page, enter the same ID again to confirm that SQLite retained the note. A lookup for an unused ID shows the no-result state. The browser checks obvious input mistakes early, and Flask still validates incoming requests. Check the HTTP status even when `fetch` succeeds, then use `textContent` for note titles and status messages so the browser displays them as text. [Fetch responses](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch) · [textContent](https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent)

### Adapt this to your existing frontend

Keep the existing framework, components, and styles. Wire the current submit and lookup handlers to `POST /notes` with a JSON title and `GET /notes/<id>`. Map the request and response to the app's existing loading, success, empty, and error states. Use the framework's normal text binding for the returned title.

When a separate frontend server uses a different scheme, host, or port, direct browser requests require the API to allow that frontend's origin through CORS. A frontend proxy can forward API requests while keeping the browser on the frontend's origin. The sample uses Flask to serve both resources. [Same-origin policy](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy) · [CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)

### Browser verification

<dl class="article-verification">
<dt>Tested versions</dt>
<dd>Chromium 160.0.8195.19 on Windows with the same Flask 3.1.3 backend.</dd>
<dt>Outcomes</dt>
<dd>The page showed the initial and loading states, created and retrieved a note, and retrieved it again by ID after refresh. It displayed a title containing HTML markup as literal text. Invalid form input, an HTTP <code>400</code> from Flask, a missing note, and a stopped Flask server produced the expected messages. After Flask restarted, the same page retrieved the saved note again.</dd>
<dt>Scope</dt>
<dd>The documented browser page against the local server and temporary database.</dd>
</dl>

## Build with AI

Use these prompts in order with any coding assistant. Provide the project tree, relevant routes and frontend files, Python and Flask versions, existing test commands, and the API examples above. Ask the assistant to report the commands it ran, their exit status, and relevant output. Run the checks yourself before using the next prompt. If a check fails or cannot run, stop at that step.

You choose the local environment, port, frontend origin or proxy, and persistent database directory. Confirm that the database is writable by the application user and outside public assets. Approve any migration and use a disposable database for tests.

### 1. Inspect the project

<div class="article-prompt">
<div class="article-prompt-label">AI prompt</div>

```text
Inspect the project read-only. Locate the app entry point, existing routes, database configuration and migrations, note-related UI, and test commands. Identify any conflicts with GET /health, POST /notes, and GET /notes/<id>. Preserve all files. Run only existing checks that leave project files and data untouched. Report the evidence and propose the smallest compatible changes. Stop here if checks fail, cannot run safely, or a route conflict needs my decision.
```

</div>

### 2. Establish Flask

<div class="article-prompt">
<div class="article-prompt-label">AI prompt</div>

```text
Add the documented Flask health check using the project's existing app setup. Keep all existing routes, configuration, and behavior. GET /health must return HTTP 200 and JSON {"ok":true}. Run an HTTP or Flask test-client check and the relevant existing route tests. Report the actual status, response, and test results. Stop here if validation fails.
```

</div>

### 3. Add SQLite persistence

<div class="article-prompt">
<div class="article-prompt-label">AI prompt</div>

```text
Implement only the notes API and repeatable database initialization. Reuse the project's migration conventions and the data path I approved outside public assets. Close connections after use and bind SQL values as parameters. POST /notes accepts a JSON title of 1 to 100 characters after trimming and returns 201 with {id,title}; invalid input returns 400. GET /notes/<id> returns 200 with {id,title} or 404 for a missing note. Preserve existing routes and data. Use a temporary database to check repeatable initialization, creation, retrieval, invalid input, missing IDs, and persistence after a server restart. Report actual responses and stop here if any check fails.
```

</div>

### 4. Connect the existing frontend

<div class="article-prompt">
<div class="article-prompt-label">AI prompt</div>

```text
Wire the existing note controls to POST /notes and GET /notes/<id> using the frontend's current request and rendering patterns. Preserve its framework, styling, navigation, and unrelated functionality. Use relative API URLs under the same origin or the proxy I configured. Render titles as text and handle loading, success, no result, validation errors, HTTP errors, and network failures. With temporary storage, check creation, lookup after refresh, invalid input, a missing ID, and an unavailable backend in the browser. Show the observed results and stop here if any check fails.
```

</div>

### 5. Verify the implementation

<div class="article-prompt">
<div class="article-prompt-label">AI prompt</div>

```text
Verify the integrated implementation without changing files. Run relevant existing regressions and repeat the documented API and browser checks with temporary storage. Confirm initialization preserves records, the saved ID works after browser refresh and server restart, and markup in a title displays as text. Report the environment, commands, actual HTTP statuses, visible UI states, and any skipped checks. Stop and report the first failure before calling the implementation verified.
```

</div>

Independently confirm the app uses the intended database path, the page connects to the intended API origin, and existing routes and screens still work. Reopen a saved note after restarting Flask and check invalid input, missing records, and a stopped server in your browser.

## Troubleshooting

### HTTP and browser requests

<details class="article-troubleshooting">
<summary>Connection, response, and CORS errors</summary>

- **The page says it cannot reach the API.** Request `/health` directly on the Flask host and port. If the connection is refused and Flask logs no request, check whether the process is listening at that address. Start the local server or correct the URL, then confirm `/health` returns `200` and retry the browser action. The health check only confirms that Flask responds.
- **The API returns an HTTP error.** In the browser's Network panel, check the method, URL, status, and response body. A `400` on creation points to the JSON body or title. A `404` with `note not found` means the lookup found no matching ID. For a `500`, read the Flask traceback before changing anything. Correct the input, URL, or reported server fault, then confirm the original request returns the documented response. [Fetch response handling](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#checking_response_status)
- **A direct request works but the browser reports a CORS error.** Compare the page and API origins. Check the console and the JSON POST's `OPTIONS` preflight in the Network panel. A missing or mismatched allow-origin header can block the browser request. Serve both from the same origin, use a same-origin proxy, or configure the API to allow the exact frontend origin and required methods and headers. Retry from the browser and check that it can read the response. [CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)

</details>

### SQLite storage

<details class="article-troubleshooting">
<summary>Database paths, tables, permissions, locks, and persistence</summary>

Use the steps below to identify which file and operation failed. The [Python and SQLite guide](/guides/python-sqlite/#security-and-troubleshooting) covers the underlying SQLite errors. [SQLite result codes](https://sqlite.org/rescode.html)

- **The API reads the wrong database.** If known notes return `404` or a second database file appears, inspect the resolved `database` path from `app.py` in the same deployment environment as Flask. Compare it with the location used during initialization. Point the service at the intended existing file, then retrieve a known ID before writing.
- **The server logs `no such table: notes`.** After confirming the path, inspect the `sqlite_schema` table through a read-only connection. If the file exists and the `notes` table is absent, run the documented `init-db` command against that file. Confirm the table now exists and retry the request with a disposable note. [SQLite schema table](https://sqlite.org/schematab.html)
- **SQLite cannot open the file or reports it as read-only.** Check the file, its parent directory, and the underlying mount as the service user. If access is missing, grant that user only the access it needs to the intended directory and file. Confirm the service can create and retrieve a disposable note without broadening public access.
- **Writes fail with `database is locked`.** Check the traceback and whether another process or request is holding a transaction open. End transactions you control and keep database work short. After the lock clears, check whether the first write took effect before retrying the POST, which can create a second note. Verify with overlapping writes against a temporary database.
- **A note disappears after restart or redeploy.** Record the create response and confirm the ID can be retrieved before restarting. If it disappears only afterward, compare the resolved path and storage mount before and after. Attach persistent local storage and use the same file across deploys. Recover missing data from a verified backup if available. Repeat create, restart, and retrieve in staging, including a redeploy if that is when data disappeared.

</details>

## Fit and limitations

This design supports one application process and a local database file. Keep the database file on persistent local storage and plan for serialized writes.

## Production readiness

The tested scope is the local API and browser flow with temporary SQLite storage, including persistence across a Flask restart. Verify the following separately on the intended deployment.

- **Access control.** Authenticate users and authorize access to each note on the server. Include a test that a signed-in user cannot read another user's note. The demo has no account or ownership model. See the [authentication and authorization fundamentals](/fundamentals/authentication/).
- **Serving and transport.** Run Flask with a production WSGI server and terminate HTTPS at the server, platform, or reverse proxy. Check the public HTTPS URL and certificate. [Flask deployment guide](https://flask.palletsprojects.com/en/stable/deploying/) · [Flask security considerations](https://flask.palletsprojects.com/en/stable/web-security/)
- **Storage and recovery.** Mount persistent local storage outside the public directory. Schedule consistent SQLite backups using the online backup API or another documented method, keep a copy off the application host, and test restoring it into an isolated directory. Verify a saved note after the restore. [SQLite backup documentation](https://sqlite.org/backup.html)
- **Monitoring.** Track request failures, latency, available disk space, backup failures, and recurring database locks. Use application logs for diagnosis and keep note contents out of them. Check that alerts reach an operator. The demo's `/health` route can confirm Flask responds. Use a separate check to confirm that the database is accessible. [Flask logging](https://flask.palletsprojects.com/en/stable/logging/)
- **Concurrency.** SQLite allows one writer at a time per database file. Measure lock errors and write latency under the expected load. Consider PostgreSQL when recurring write contention exceeds the application's latency needs or when multiple application hosts need a shared database service. [SQLite usage guidance](https://sqlite.org/whentouse.html) · [PostgreSQL concurrency documentation](https://www.postgresql.org/docs/current/mvcc-intro.html)

## Official references

- [Flask database connections and initialization](https://flask.palletsprojects.com/en/stable/tutorial/database/)
- [Flask JSON request parsing](https://flask.palletsprojects.com/en/stable/api/#flask.Request.get_json)
- [Python sqlite3 queries and transactions](https://docs.python.org/3.10/library/sqlite3.html)
- [SQLite table creation and integer primary keys](https://www.sqlite.org/lang_createtable.html)
