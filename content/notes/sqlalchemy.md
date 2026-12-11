---
title: SQLAlchemy quick start
---

Install SQLAlchemy 2.x in a Python virtual environment. Run the example as a Python script.

```python
from sqlalchemy import create_engine, text
engine = create_engine('sqlite://')
with engine.connect() as conn:
    print(conn.execute(text('select 1')).scalar_one())
```

### Configuration and troubleshooting

Check that the runtime and installed package match the version in the linked documentation. This example requires no environment variables. Keep deployment credentials in server-side configuration.
