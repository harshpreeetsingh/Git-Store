"""Fetch current GitHub totals for the curated inventory in bounded batches."""

import json, os, urllib.request, re
from datetime import datetime, timezone
from pathlib import Path


def read(path):
    return json.loads(Path(path).read_text())


def refresh():
    groups = read("src/platform-apps.json") + [
        read("src/developer.json")["rows"],
        read("src/github.json")["top"],
    ]
    names = sorted({row["repo"].lower() for group in groups for row in group})
    assert all(re.fullmatch(r"[\w-]+/[\w.-]+", n, re.ASCII) for n in names)
    counts = {}
    for start in range(0, len(names), 45):
        batch = names[start : start + 45]
        fields = []
        for i, repo in enumerate(batch):
            owner, name = repo.split("/")
            fields.append(
                f'r{i}:repository(owner:"{owner}",name:"{name}"){{stargazerCount}}'
            )
        req = urllib.request.Request(
            "https://api.github.com/graphql",
            data=json.dumps({"query": "query {" + " ".join(fields) + "}"}).encode(),
            headers={
                "Authorization": "Bearer " + os.environ["GITHUB_TOKEN"],
                "Content-Type": "application/json",
            },
        )
        with urllib.request.urlopen(req, timeout=40) as response:
            body = json.load(response)
        if any(e.get("type") != "NOT_FOUND" for e in body.get("errors", [])):
            raise RuntimeError("GitHub query failed")
        for i, repo in enumerate(batch):
            row = body["data"][f"r{i}"]
            if row and isinstance(row["stargazerCount"], int):
                counts[repo] = row["stargazerCount"]
    if len(counts) < len(names) * 0.95:
        raise ValueError("Incomplete ranking data")
    print(len(counts), "of", len(names), "refreshed")
    Path("docs/app/rankings.json").write_text(
        json.dumps(
            dict(updated=datetime.now(timezone.utc).isoformat(), counts=counts),
            indent=1,
        )
        + "\n"
    )


if __name__ == "__main__":
    refresh()
