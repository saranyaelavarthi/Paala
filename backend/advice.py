"""Look up frost advice from rules/advice.csv.

Edit rules/advice.csv at the repo root. backend/rules/advice.csv is a copy that gets
packaged with the Lambdas (each function only ships the backend/ folder). A test
fails if the two files differ; fix it with: cp rules/advice.csv backend/rules/advice.csv

Advice text comes only from the CSV. If a crop/stage pair is missing we raise
an error instead of falling back to some made-up text.
"""
import csv
from dataclasses import dataclass
from pathlib import Path

DEFAULT_RULES = Path(__file__).resolve().parent / "rules" / "advice.csv"
REQUIRED_COLUMNS = ["crop", "stage", "advice_hi", "advice_en", "source_url"]
UNVERIFIED_MARK = "TO VERIFY"

# Short names for the sources, so screens and share text do not show long links.
# The full URL stays the link target.
SOURCE_LABELS = {
    "https://www.krishijagran.com/agriculture-world/pau-issues-advisory-for-farmers-warns-against-upcoming-cold-wave-week/":
        "PAU advisory (via Krishi Jagran)",
    "https://epubs.icar.org.in/index.php/IndFarm/article/view/49947":
        "ICAR Indian Farming, CPRI scientists (2014)",
}


def source_label(url):
    """Readable name for a source URL; falls back to the text itself."""
    return SOURCE_LABELS.get((url or "").strip(), (url or "").strip())


class AdviceNotFound(KeyError):
    pass


@dataclass(frozen=True)
class Advice:
    crop: str
    stage: str
    advice_hi: str
    advice_en: str
    source_url: str

    @property
    def verified(self):
        return UNVERIFIED_MARK not in self.source_url


def _key(crop, stage):
    return crop.strip().lower(), stage.strip().lower()


def load_rules(path=DEFAULT_RULES):
    with open(path, encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        missing = [c for c in REQUIRED_COLUMNS if c not in (reader.fieldnames or [])]
        if missing:
            raise ValueError(f"advice file is missing columns: {missing}")
        rules = {}
        for row in reader:
            key = _key(row["crop"], row["stage"])
            if key in rules:
                raise ValueError(f"duplicate advice row for {key}")
            rules[key] = Advice(*(row[c].strip() for c in REQUIRED_COLUMNS))
    return rules


def get_advice(crop, stage, rules=None):
    rules = load_rules() if rules is None else rules
    try:
        return rules[_key(crop, stage)]
    except KeyError:
        raise AdviceNotFound(f"no advice for crop={crop!r} stage={stage!r}") from None
