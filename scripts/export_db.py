"""Export database/india_art_forms.db to src/data/art_forms.json for the static web app."""

import json
import os
import sqlite3

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(ROOT, "database", "india_art_forms.db")
OUT_PATH = os.path.join(ROOT, "src", "data", "art_forms.json")


def export_db() -> None:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    rows = conn.execute(
        """
        SELECT
            "Id",
            "Name",
            "State",
            "Art_form_type",
            "About/Summary",
            "Images",
            "Videos",
            "External wiki link"
        FROM art_forms
        ORDER BY "State", "Id"
        """
    ).fetchall()
    conn.close()

    data = []
    for row in rows:
        art_form_type = (row["Art_form_type"] or "").strip()
        if "-" in art_form_type:
            category, subtype = art_form_type.split("-", 1)
            category = category.strip()
            subtype = subtype.strip()
        else:
            category = art_form_type
            subtype = ""

        data.append(
            {
                "id": row["Id"],
                "name": row["Name"],
                "state": row["State"],
                "art_form_type": art_form_type,
                "category": category,
                "subtype": subtype,
                "summary": row["About/Summary"],
                "image": row["Images"],
                "video": row["Videos"],
                "wiki_link": row["External wiki link"],
            }
        )

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    print(f"Exported {len(data)} art forms to {OUT_PATH}")


if __name__ == "__main__":
    export_db()
