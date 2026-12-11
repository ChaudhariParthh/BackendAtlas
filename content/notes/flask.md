---
title: Flask quick start
---

Create a virtual environment, install Flask, save the example as app.py and run flask run locally.

```python
from flask import Flask
app = Flask(__name__)
@app.get('/')
def index():
    return {'ok': True}
```

### Configuration and troubleshooting

Check that the runtime and installed package match the version in the linked documentation. This example requires no environment variables. Keep deployment credentials in server-side configuration.
