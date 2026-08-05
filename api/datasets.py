"""Sample dataset catalog."""
from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path


@dataclass
class SampleDataset:
    id: str
    name: str
    description: str
    icon: str
    files: list[str] = field(default_factory=list)


SAMPLE_DATASETS: list[SampleDataset] = [
    SampleDataset(
        id="fraud",
        name="Credit Card Fraud",
        description="5K US card transactions with merchant, location, and demographic data, 22 confirmed fraud cases",
        icon="shield-alert",
        files=["transactions.csv"],
    ),
]

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


def get_dataset_paths(dataset_id: str) -> list[str]:
    """Resolve a sample dataset ID to absolute file paths.

    Raises ValueError for unknown dataset IDs.
    """
    for ds in SAMPLE_DATASETS:
        if ds.id == dataset_id:
            base = DATA_DIR / dataset_id
            return [str(base / f) for f in ds.files]
    raise ValueError(f"Unknown dataset: '{dataset_id}'")
