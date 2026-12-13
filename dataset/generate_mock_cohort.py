import json
import random
from collections import Counter
from pathlib import Path


RECORD_COUNT = 2000
POPULARITY_SEED = 20261115
SEGMENT_BOOST = 20.0
ZIPF_EXPONENT = 1.2

RELEASE_FREQUENCY_DISTRIBUTION = [
    ("Several times a week or more", 0.30),
    ("About weekly", 0.35),
    ("About monthly", 0.25),
    ("Less often, or on request", 0.10),
]
BANDWIDTH_DISTRIBUTION = [
    ("About half a day", 0.30),
    ("About one day", 0.40),
    ("About three days", 0.22),
    ("Five days or more", 0.08),
]
GOAL_DISTRIBUTION = [
    ("Developer Experience", 0.30),
    ("Organizational Effectiveness", 0.40),
    ("Product Excellence", 0.30),
]
TECH_LEVEL_DISTRIBUTION = [
    ("Low", 0.40),
    ("Partial", 0.40),
    ("High", 0.20),
]
TEAM_INTRUSION_DISTRIBUTION = [
    ("Passive Only", 0.30),
    ("Light Participation", 0.50),
    ("Active Collaboration", 0.20),
]

FRICTION_AREAS = [
    "Process",
    "Developer Enablement",
    "Quality",
    "System",
    "Team",
    "Output",
    "Business",
    "Customer",
]
RELEASE_FREQUENCIES = [value for value, _ in RELEASE_FREQUENCY_DISTRIBUTION]
BANDWIDTH_LEVELS = [value for value, _ in BANDWIDTH_DISTRIBUTION]
GOALS = [value for value, _ in GOAL_DISTRIBUTION]

REPO_ROOT = Path(__file__).resolve().parent.parent
METRICS_DATA_PATH = REPO_ROOT / "compass" / "data" / "data.json"
OUTPUT_PATH = REPO_ROOT / "compass" / "data" / "mock_cohort_data.json"

COHORT_RNG = random.Random(POPULARITY_SEED + 3)
METRIC_SELECTION_RNG = random.Random(POPULARITY_SEED + 2)


def load_metric_details() -> dict[int, tuple[str, float]]:
    catalog = json.loads(METRICS_DATA_PATH.read_text(encoding="utf-8"))
    metric_details = {}
    for item in catalog:
        metric_id = item.get("id")
        if not item.get("type") or not isinstance(metric_id, int):
            continue
        name = item.get("name")
        value = item.get("value")
        if not isinstance(name, str) or not isinstance(value, (int, float)):
            raise ValueError(f"Metric {metric_id} is missing its name or value")
        if metric_id in metric_details:
            raise ValueError(f"Duplicate metric ID {metric_id} found in {METRICS_DATA_PATH}")
        metric_details[metric_id] = (name, float(value))

    if not metric_details:
        raise ValueError(f"No metric IDs found in {METRICS_DATA_PATH}")
    return metric_details


def build_metric_popularity_weights(
    metric_details: dict[int, tuple[str, float]],
) -> dict[int, float]:
    value_counts = Counter(value for _, value in metric_details.values())
    rank_by_value: dict[float, float] = {}
    next_rank = 1
    for value in sorted(value_counts, reverse=True):
        rank_by_value[value] = next_rank + (value_counts[value] - 1) / 2
        next_rank += value_counts[value]
    return {
        metric_id: 1 / (rank_by_value[value] ** ZIPF_EXPONENT)
        for metric_id, (_, value) in metric_details.items()
    }


METRIC_DETAILS = load_metric_details()
METRIC_IDS = sorted(METRIC_DETAILS)
METRIC_POPULARITY_WEIGHTS = build_metric_popularity_weights(METRIC_DETAILS)


def build_segment_metric_boosts() -> dict[tuple[str, str], set[int]]:
    rng = random.Random(POPULARITY_SEED + 1)
    ranked_ids = sorted(
        METRIC_POPULARITY_WEIGHTS,
        key=lambda metric_id: METRIC_POPULARITY_WEIGHTS[metric_id],
        reverse=True,
    )
    boost_candidates = ranked_ids[8:]
    return {
        (goal, release_frequency): set(rng.sample(boost_candidates, 3))
        for goal in GOALS
        for release_frequency in RELEASE_FREQUENCIES
    }


SEGMENT_METRIC_BOOSTS = build_segment_metric_boosts()


def weighted_sample_metric_ids(
    metric_count: int,
    goal: str,
    release_frequency: str,
) -> list[int]:
    boosted_ids = SEGMENT_METRIC_BOOSTS[(goal, release_frequency)]
    weighted_ids = [
        (
            metric_id,
            weight * (SEGMENT_BOOST if metric_id in boosted_ids else 1),
        )
        for metric_id, weight in METRIC_POPULARITY_WEIGHTS.items()
    ]
    # Efraimidis-Spirakis weighted sampling without replacement.
    ranked = sorted(
        weighted_ids,
        key=lambda item: METRIC_SELECTION_RNG.random() ** (1 / item[1]),
        reverse=True,
    )
    return sorted(metric_id for metric_id, _ in ranked[:metric_count])


def choose_weighted(
    distribution: list[tuple[str, float]],
) -> str:
    values, weights = zip(*distribution)
    return COHORT_RNG.choices(values, weights=weights, k=1)[0]


def create_record(index: int) -> dict:
    friction_count = COHORT_RNG.randint(1, 3)
    metric_count = COHORT_RNG.randint(3, 8)
    release_frequency = choose_weighted(RELEASE_FREQUENCY_DISTRIBUTION)
    goal = choose_weighted(GOAL_DISTRIBUTION)

    return {
        "user_id": f"mock_usr_{index + 1:03d}",
        "cohort_releaseFrequency": release_frequency,
        "cohort_goal": goal,
        "cohort_friction": COHORT_RNG.sample(FRICTION_AREAS, friction_count),
        "cohort_techLevel": choose_weighted(TECH_LEVEL_DISTRIBUTION),
        "cohort_teamIntrusion": choose_weighted(TEAM_INTRUSION_DISTRIBUTION),
        "cohort_bandwidth": choose_weighted(BANDWIDTH_DISTRIBUTION),
        "selected_metric_ids": weighted_sample_metric_ids(
            metric_count,
            goal,
            release_frequency,
        ),
    }


def create_records() -> list[dict]:
    return [create_record(index) for index in range(RECORD_COUNT)]


def print_cohort_distribution(records: list[dict]) -> None:
    cell_counts = Counter(
        (
            record["cohort_releaseFrequency"],
            record["cohort_bandwidth"],
            record["cohort_goal"],
        )
        for record in records
    )
    print("Cohort cell distribution (release frequency / bandwidth / goal):")
    for release_frequency in RELEASE_FREQUENCIES:
        for bandwidth in BANDWIDTH_LEVELS:
            for goal in GOALS:
                count = cell_counts[(release_frequency, bandwidth, goal)]
                print(f"  {release_frequency} / {bandwidth} / {goal}: {count}")


def main() -> None:
    records = create_records()
    OUTPUT_PATH.write_text(
        json.dumps(records, indent=2) + "\n",
        encoding="utf-8",
    )
    metric_counts = {
        metric_id: sum(
            metric_id in record["selected_metric_ids"]
            for record in records
        )
        for metric_id in METRIC_IDS
    }
    top_metrics = sorted(
        metric_counts.items(),
        key=lambda item: (-item[1], item[0]),
    )[:10]

    print(f"Wrote {len(records)} mock cohort records to {OUTPUT_PATH}")
    print("Top 10 selected metrics:")
    for metric_id, count in top_metrics:
        name, company_count = METRIC_DETAILS[metric_id]
        print(
            f"  {name} (ID {metric_id}, {company_count:g} companies): "
            f"{count / len(records) * 100:.1f}% adoption"
        )
    print_cohort_distribution(records)


if __name__ == "__main__":
    main()
