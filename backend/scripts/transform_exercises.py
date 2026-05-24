"""
Transform raw exercises.json (from free public dataset) into a Django fixture
for the workouts.Exercise model.

Usage:
    python backend/scripts/transform_exercises.py <path/to/exercises.json>

Output:
    backend/workouts/fixtures/exercises.json  (loadable with `manage.py loaddata exercises`)
"""

import json
import sys
import uuid
from pathlib import Path

# Maps every specific muscle name from the source dataset to one of the
# MuscleGroup choices defined on the Exercise model (chest/back/shoulders/
# arms/legs/core). Any muscle not listed here will be caught by the fallback
# logic in resolve_muscle_group().
MUSCLE_GROUP_MAP = {
    # chest
    "chest": "chest",
    # back
    "lats": "back",
    "middle back": "back",
    "lower back": "back",
    "traps": "back",
    "neck": "back",
    # shoulders
    "shoulders": "shoulders",
    "front delts": "shoulders",
    "middle delts": "shoulders",
    "rear delts": "shoulders",
    # arms
    "biceps": "arms",
    "triceps": "arms",
    "forearms": "arms",
    # legs
    "quadriceps": "legs",
    "hamstrings": "legs",
    "glutes": "legs",
    "calves": "legs",
    "adductors": "legs",
    "abductors": "legs",
    "hip flexors": "legs",
    # core
    "abdominals": "core",
}

# Maps every equipment string from the source dataset to one of the Equipment
# choices on the Exercise model (barbell/dumbbell/machine/cable/bodyweight/other).
# "body only" → bodyweight, "e-z curl bar" → barbell, everything exotic → other.
# Any value not listed here also falls back to "other" (see resolve_equipment).
EQUIPMENT_MAP = {
    "barbell": "barbell",
    "e-z curl bar": "barbell",
    "dumbbell": "dumbbell",
    "machine": "machine",
    "cable": "cable",
    "body only": "bodyweight",
    "bands": "other",
    "foam roll": "other",
    "kettlebells": "other",
    "medicine ball": "other",
    "exercise ball": "other",
    "other": "other",
}

# Secondary lookup used when primaryMuscles yields no match. The source
# dataset's "category" field (e.g. "chest", "back", "cardio") often directly
# names a MuscleGroup, so we try that before giving up.
CATEGORY_MUSCLE_FALLBACK = {
    "chest": "chest",
    "back": "back",
    "shoulders": "shoulders",
    "arms": "arms",
    "legs": "legs",
    "core": "core",
    "cardio": "cardio",
}


def resolve_muscle_group(entry: dict) -> str:
    """
    Determine the single muscle_group value for an exercise entry.

    Strategy (in order):
    1. Walk the entry's primaryMuscles list and return the first one that
       matches a key in MUSCLE_GROUP_MAP.
    2. If no primary muscle matched, try the entry's category field against
       CATEGORY_MUSCLE_FALLBACK (handles generic categories like "cardio").
    3. If primaryMuscles was non-empty but unrecognised, default to "arms"
       (most unrecognised muscles in this dataset are arm variants).
    4. If the entry had no primaryMuscles at all, default to "other".
    """
    primary = entry.get("primaryMuscles") or []
    for muscle in primary:
        group = MUSCLE_GROUP_MAP.get(muscle.lower())
        if group:
            return group

    category = (entry.get("category") or "").lower()
    if category == "cardio":
        return "cardio"
    if category in CATEGORY_MUSCLE_FALLBACK:
        return CATEGORY_MUSCLE_FALLBACK[category]

    return "other" if not primary else "arms"


def resolve_equipment(entry: dict) -> str:
    """
    Map the source dataset's free-text equipment field to one of the
    Equipment model choices.

    Lowercases and strips the raw value before looking it up in EQUIPMENT_MAP.
    Any value not present in the map (including null/empty) defaults to "other".
    """
    raw = (entry.get("equipment") or "").lower().strip()
    return EQUIPMENT_MAP.get(raw, "other")


def build_description(entry: dict) -> str:
    """
    Build the description text stored in Exercise.description.

    The model has no dedicated columns for instructions, difficulty level,
    mechanic type, force direction, or secondary muscles — so this function
    packs all of that into one human-readable string:

    - Instructions are formatted as a numbered list (1. Step one\n2. Step two…)
    - A metadata footer follows (Level / Mechanic / Force / Secondary muscles),
      only including fields that are present in the source entry.

    The two sections are separated by a blank line. Returns None if there is
    nothing to write (no instructions and no metadata).
    """
    parts = []

    instructions = entry.get("instructions") or []
    if instructions:
        parts.append("\n".join(f"{i + 1}. {step}" for i, step in enumerate(instructions)))

    meta = []
    if entry.get("level"):
        meta.append(f"Level: {entry['level']}")
    if entry.get("mechanic"):
        meta.append(f"Mechanic: {entry['mechanic']}")
    if entry.get("force"):
        meta.append(f"Force: {entry['force']}")
    secondary = entry.get("secondaryMuscles") or []
    if secondary:
        meta.append(f"Secondary muscles: {', '.join(secondary)}")

    if meta:
        parts.append("\n".join(meta))

    return "\n\n".join(parts) if parts else None


def transform(source_path: str) -> list:
    """
    Read the raw exercises.json file and return a list of Django fixture
    objects ready to be serialised.

    For each source entry this function:
    - Skips entries with no name, or whose name was already seen (deduplication).
    - Delegates field resolution to resolve_muscle_group, resolve_equipment,
      and build_description.
    - Generates a fresh UUID as the primary key (the model uses UUIDField).
    - Sets is_custom=False and created_by=None because these are system-level
      seed exercises, not user-created ones.

    Returns a list of dicts in Django's loaddata fixture format:
    [{"model": "workouts.exercise", "pk": "...", "fields": {...}}, ...]
    """
    with open(source_path, encoding="utf-8") as f:
        data = json.load(f)

    if isinstance(data, dict):
        first_val = next(iter(data.values()))
        if isinstance(first_val, list):
            # {"category": [{...}, ...]} — flatten all groups
            exercises = [ex for group in data.values() for ex in group]
        else:
            # {"Exercise Name": {...}} — keys are names
            exercises = [{"name": k, **v} for k, v in data.items()]
    else:
        exercises = data

    seen_names = set()
    fixture = []

    for entry in exercises:
        name = (entry.get("name") or "").strip()
        if not name or name in seen_names:
            continue
        seen_names.add(name)

        muscle_group = resolve_muscle_group(entry)
        equipment = resolve_equipment(entry)
        description = build_description(entry)

        fixture.append({
            "model": "workouts.exercise",
            "pk": str(uuid.uuid4()),
            "fields": {
                "name": name[:100],          # CharField(max_length=100)
                "muscle_group": muscle_group,
                "equipment": equipment,
                "description": description,
                "is_custom": False,
                "created_by": None,
                "created_at": "2026-01-01T00:00:00Z",
            },
        })

    return fixture


def main():
    """
    CLI entry point.

    Reads the source path from argv[1], runs the transformation, then writes
    the resulting fixture to backend/workouts/fixtures/exercises.json.
    The fixtures directory is created if it doesn't already exist.
    """
    if len(sys.argv) < 2:
        print("Usage: python backend/scripts/transform_exercises.py <path/to/exercises.json>")
        sys.exit(1)

    source = sys.argv[1]
    fixture = transform(source)

    out_path = Path(__file__).parent.parent / "workouts" / "fixtures" / "exercises.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(fixture, f, indent=2, ensure_ascii=False)

    print(f"Written {len(fixture)} exercises → {out_path}")


if __name__ == "__main__":
    main()
