"""Solver service: CP-SAT over the schedule problem.

Placeholder. The HTTP contract is fixed by the backend adapter:
GET /healthz -> 200, POST /solve -> JSON Solution.
The real implementation replaces this module; the endpoints stay.
"""

from fastapi import FastAPI
from fastapi.responses import JSONResponse

app = FastAPI(title="EDU_desu solver", version="0.0.0")


@app.get("/healthz")
def healthz() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/solve")
def solve() -> JSONResponse:
    return JSONResponse(
        status_code=501,
        content={"detail": "solver is not implemented yet"},
    )
