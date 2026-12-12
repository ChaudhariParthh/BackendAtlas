---
title: Flask quick start
prerequisites: Python 3.10 and an isolated Python environment
example:
  versions: Flask 3.1.3; Python 3.10.6
  status: tested
  checked: "2026-12-12"
  details: The Flask test client returned HTTP 200 with ok=true on /health.
---

Install Flask in a virtual environment, save the route as `app.py`, and run `python -m flask --app app run`. Request `http://127.0.0.1:5000/health` and expect `{"ok":true}`.

```bash
python -m pip install Flask==3.1.3
```

```python
from flask import Flask

app = Flask(__name__)

@app.get("/health")
def health():
    return {"ok": True}
```

Run the command from the directory containing `app.py` if Flask cannot import the application. Use a dedicated WSGI server for deployment. See the deployment documentation in the official sources.
