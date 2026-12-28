"""Publish metadata only. Never import commands, binaries or install IDs from search."""

from datetime import datetime, timezone, timedelta
import os, json, re, urllib.error, urllib.request, urllib.parse
from pathlib import Path


def github(path):
    req = urllib.request.Request(
        "https://api.github.com/" + path,
        headers={
            "Authorization": "Bearer " + os.environ["GITHUB_TOKEN"],
            "Accept": "application/vnd.github+json",
        },
    )
    with urllib.request.urlopen(req, timeout=25) as res:
        return json.load(res)


def collect():
    now = datetime.now(timezone.utc)
    since = (now - timedelta(days=30)).date().isoformat()
    found = {}
    for topic in ["tauri", "desktop-app", "macos", "android", "electron", "windows"]:
        q = f"created:>={since} stars:>=100 forks:>=5 size:>=500 archived:false fork:false topic:{topic}"
        rows = github(
            "search/repositories?sort=stars&per_page=55&q=" + urllib.parse.quote(q)
        )["items"]
        for r in rows:
            repo = r["full_name"]
            desc = " ".join((r["description"] or "").split())
            if (
                not r["license"]
                or not r["language"]
                or not desc
                or r["fork"]
                or r["archived"]
                or r["disabled"]
            ):
                continue
            if not re.fullmatch(r"[\w-]+/[\w.-]+", repo, re.ASCII):
                continue
            if re.search(
                r"crack|keygen|bypass|jailbreak|executor|warez|cheat|unlock|driver|pirat|nsfw|exploit|spoof|activator|https?://",
                repo + " " + desc,
                re.I,
            ):
                continue
            created = r["created_at"]
            days = (
                now - datetime.fromisoformat(created.replace("Z", "+00:00"))
            ).total_seconds() / 86400
            if not 0 <= days <= 30:
                continue
            stars = r["stargazers_count"]
            found[repo] = dict(
                repo=repo,
                created=created,
                stars=stars,
                description=desc[:155],
                score=stars / (days + 2),
            )
    # Compare successive snapshots without retaining user identities.
    previous = json.loads(Path("docs/app/discovery.json").read_text())
    elapsed = (
        now - datetime.fromisoformat(previous["updated"])
    ).total_seconds() / 86400
    totals = {item["repo"]: item["stars"] for item in previous["apps"]}
    apps = []
    for row in sorted(found.values(), key=lambda x: -x["score"])[:55]:
        try:
            release = github("repos/" + row["repo"] + "/releases/latest")
        except urllib.error.HTTPError as e:
            if e.code == 404:
                continue
            raise
        if not any(
            a["name"]
            .lower()
            .endswith(
                (
                    ".exe",
                    ".msi",
                    ".dmg",
                    ".apk",
                    ".deb",
                    ".appimage",
                    ".rpm",
                    ".msix",
                    ".pkg",
                )
            )
            for a in release["assets"]
        ):
            continue
        if 0.5 <= elapsed <= 3 and row["repo"] in totals:
            row["growth"] = round((row["stars"] - totals[row["repo"]]) / elapsed)
        del row["score"]
        apps.append(row)
        print(row["repo"], row["stars"], flush=True)
        if len(apps) == 22:
            break
    if len(apps) < 6:
        raise ValueError("Insufficient fresh releases")
    Path("docs/app/discovery.json").write_text(
        json.dumps(
            dict(updated=now.isoformat(), apps=apps), indent=2, ensure_ascii=False
        )
        + "\n"
    )


if __name__ == "__main__":
    collect()
