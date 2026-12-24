
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional

from models import (
    check_blp,
    check_biba,
    BLP_LEVELS,
    BIBA_LEVELS
)

app = FastAPI(title="Access Control API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class AccessRequest(BaseModel):
    model: str
    subject_level: str
    object_level: str
    operation: str
    rules: Optional[dict] = Field(default_factory=dict)
    graph: Optional[dict] = Field(default_factory=dict)


@app.get("/")
def root():
    return {
        "status": "running",
        "models": ["blp", "biba"]
    }


@app.post("/check-access")
def check_access(req: AccessRequest):

    if req.model not in ("blp", "biba"):
        raise HTTPException(
            status_code=400,
            detail="Unknown security model."
        )

    graph = req.graph or {}

    # Use the predefined hierarchy when no custom graph is supplied.
    if not graph:
        if req.model == "blp":
            graph = {
                "Top Secret": ["Secret"],
                "Secret": ["Confidential-A", "Confidential-B"],
                "Confidential-A": ["Unclassified"],
                "Confidential-B": ["Unclassified"],
                "Unclassified": []
            }
        else:
            graph = {
                "High": ["Medium"],
                "Medium": ["Analyst-A", "Analyst-B"],
                "Analyst-A": ["Low"],
                "Analyst-B": ["Low"],
                "Low": []
            }

    # Validate that the requested levels exist in the graph.
    if req.subject_level not in graph:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown subject level: {req.subject_level}"
        )

    if req.object_level not in graph:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown object level: {req.object_level}"
        )

    if req.model == "blp":
        return check_blp(
            req.subject_level,
            req.object_level,
            req.operation,
            req.rules,
            graph
        )

    return check_biba(
        req.subject_level,
        req.object_level,
        req.operation,
        req.rules,
        graph
    )


@app.get("/levels/{model}")
def get_levels(model: str):

    if model == "blp":
        return {"levels": BLP_LEVELS}

    if model == "biba":
        return {"levels": BIBA_LEVELS}

    raise HTTPException(
        status_code=404,
        detail="Unknown security model."
    )
