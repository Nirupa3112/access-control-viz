
BLP_LEVELS = [
    "Top Secret",
    "Secret",
    "Confidential-A",
    "Confidential-B",
    "Unclassified"
]

BIBA_LEVELS = [
    "High",
    "Medium",
    "Analyst-A",
    "Analyst-B",
    "Low"
]


def dominates(a, b, graph, visited=None):
    """
    Checks whether level 'a' dominates level 'b'
    by following the directed graph.

    Edge direction: higher level -> lower level.
    """

    if a == b:
        return True

    if visited is None:
        visited = set()

    if a in visited:
        return False

    visited.add(a)

    for child in graph.get(a, []):
        if dominates(child, b, graph, visited):
            return True

    return False


def check_blp(subject_level, object_level, operation, rules, graph=None):
    """
    Bell-LaPadula access control.

    Read/execute: No read up.
    Write: No write down.
    """

    graph = graph or {}
    rules = rules or {}

    if operation in ("read", "execute"):

        if not rules.get("no_read_up", True):
            return {
                "allowed": True,
                "reason": "Simple security rule disabled."
            }

        if dominates(subject_level, object_level, graph):
            return {
                "allowed": True,
                "reason": f"{subject_level} dominates {object_level}."
            }

        return {
            "allowed": False,
            "reason": (
                f"No read-up: {subject_level} "
                f"does not dominate {object_level}."
            )
        }

    if operation == "write":

        if not rules.get("no_write_down", True):
            return {
                "allowed": True,
                "reason": "Star-property disabled."
            }

        if dominates(object_level, subject_level, graph):
            return {
                "allowed": True,
                "reason": f"{object_level} dominates {subject_level}."
            }

        return {
            "allowed": False,
            "reason": (
                f"No write-down: {object_level} "
                f"does not dominate {subject_level}."
            )
        }

    return {
        "allowed": False,
        "reason": f"Unknown operation: {operation}"
    }


def check_biba(subject_level, object_level, operation, rules, graph=None):
    """
    Biba access control.

    Write: No write up.
    Read/execute: No read down.
    """

    graph = graph or {}
    rules = rules or {}

    if operation == "write":

        if not rules.get("no_write_up", True):
            return {
                "allowed": True,
                "reason": "Simple integrity rule disabled."
            }

        if dominates(object_level, subject_level, graph):
            return {
                "allowed": True,
                "reason": f"{object_level} dominates {subject_level}."
            }

        return {
            "allowed": False,
            "reason": (
                f"No write-up: {object_level} "
                f"does not dominate {subject_level}."
            )
        }

    if operation in ("read", "execute"):

        if not rules.get("no_read_down", True):
            return {
                "allowed": True,
                "reason": "Invocation rule disabled."
            }

        if dominates(subject_level, object_level, graph):
            return {
                "allowed": True,
                "reason": f"{subject_level} dominates {object_level}."
            }

        return {
            "allowed": False,
            "reason": (
                f"No read-down: {subject_level} "
                f"does not dominate {object_level}."
            )
        }

    return {
        "allowed": False,
        "reason": f"Unknown operation: {operation}"
    }
