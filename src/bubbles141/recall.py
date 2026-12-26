"""A single, explicit previous topic. The phone modules own retrieval and ranking."""
import re
import unicodedata


class BadInput(Exception):
    pass


SENSITIVE = re.compile(
    r"(?i)(?:password|passwd|bearer|secret|token|api[ _-]?key|credentials?|authorization|"
    r"private[ _-]?key|session[ _-]?id|cookie|access[ _-]?key|\.env\b|://[^/\s]+@|"
    r"\b(?:gh[pousr]_|github_pat_|sk-|AKIA)|[a-z0-9_+/=-]{36,})")
ABOUT = re.compile(
    r"^(?:what (?:do you know|can you (?:tell|teach) me|do you remember) about|"
    r"tell me (?:more )?about|what (?:is|are)|explain|describe|summarize|"
    r"what about|who (?:is|was)|recall)\s+(.+)$", re.I)
COUNT = re.compile(
    r"^(?:and )?how many ([\w-]+) (?:(?:does|do|did) (.+?) "
    r"(?:contain|include|have|hold|store)|(?:are |were )?(?:there )?(?:in|on|at) (.+))$", re.I)
REFERENCES = {"it", "that", "this", "them", "that one", "they", "this one", "that document",
              "the same one", "the same document", "the same project", "that project"}
FOLLOWUPS = [
    (re.compile(r"(?:and )?(?:what is its purpose|what is it (?:used )?for|why was it created)", re.I),
     re.compile(r"\b(?:purpose|used for|designed to|created to|built to)\b", re.I)),
    (re.compile(r"(?:and )?(?:where is it (?:stored|kept|located)|where is it)", re.I),
     re.compile(r"\b(?:stored|kept|located|saved) (?:in|on|at|under)\b", re.I)),
    (re.compile(r"(?:and )?(?:who (?:created|built|wrote|designed) it|who is its author)", re.I),
     re.compile(r"\b(?:author|created by|designed by|built by|written by)\b", re.I)),
]


def clean_input(text, maxlen=1024):
    if not isinstance(text, str) or len(text) > maxlen or any(
            unicodedata.category(c).startswith("C") for c in text):
        raise BadInput
    text = " ".join(text.split())
    if text.startswith(("/", "!", "\\")) or SENSITIVE.search(text):
        raise BadInput
    return text


def plan(question, prior):
    q = clean_input(question).rstrip("?.! ").strip()
    if not q:
        raise BadInput
    prior = clean_input(prior, 240)
    for pattern, cue in FOLLOWUPS:
        if pattern.fullmatch(q):
            return (q, prior, None, cue) if prior else None
    match = COUNT.fullmatch(q)
    about = ABOUT.fullmatch(q)
    unit = None
    if match:
        unit, subject = match[1], match[2] or match[3]
    elif about:
        subject = about[1]
    elif re.fullmatch(r"(?:and )?how many [\w-]+", q, re.I):
        unit, subject = q.split()[-1], "it"
    elif re.fullmatch(r"(?:tell me more|go on|what else|can you elaborate|and then)", q, re.I):
        subject = "it"
    else:
        subject = ""
    follows = subject.casefold() in REFERENCES
    if follows:
        subject = prior
        if not subject:
            return None
        q = f"How many {unit} does {subject} contain" if unit else "Tell me about " + subject
    if len(subject) > 240:
        raise BadInput
    return q, subject, unit, None


def result(status="knowledge_gap", reply="I don't have enough evidence for that.",
           evidence=0, topic=""):
    return dict(status=status, reply=reply, evidence=evidence, topic=topic)


def excerpt(value):
    if not isinstance(value, str) or SENSITIVE.search(value):
        return ""
    return " ".join("".join(c if not unicodedata.category(c).startswith("C") else " "
                            for c in value).split())[:900]


def from_documents(docs, purpose, topic, unit, cue):
    """For counts, require a direct subject, quantity and unit in one clause."""
    wanted = set(purpose.terms(topic))
    if not wanted:
        return None
    if unit:
        stem = re.escape(unit.casefold().removesuffix("s"))
        measure = re.compile(r"(?<![\w.,+-])(\d+(?:,\d{3})*)\s+" + stem + r"s?\b", re.I)
        label = re.escape(topic).replace(r"\ ", r"\s+")
        relation = re.compile(
            r"^(?:the\s+)?" + label + r"\s*(?:[:—-]\s*|"
            r"(?:has|holds|contains|includes|stores|lists|covers|tracks|comprises)\s+"
            r"(?:(?:exactly|a total of)\s+)?|"
            r"(?:uses|has)\s+(?:a |an |the )?(?:[\w-]+\s+){0,4}"
            r"(?:catalog|catalogue|index|database|collection|dataset|table|file|list)\s+"
            r"(?:with|of|containing|including|holding)\s+)$", re.I)
    rows = docs.recall(topic, 30)
    answers = {}
    for row in rows:
        line = re.sub(r"^According to my retained documents:\s*", "",
                      excerpt(row.get("content")), flags=re.I)
        if not line or not wanted.issubset(set(purpose.terms(line))):
            continue
        if cue:
            for sentence in re.split(r"(?<=[.!?])\s+|;\s*", line):
                if cue.search(sentence) and wanted.issubset(set(purpose.terms(sentence))):
                    answers.setdefault(sentence.casefold(), sentence)
            if len(answers) >= 2:
                break
        elif unit:
            for sentence in re.split(r"(?<=[.!?])\s+|;\s*|\s+(?:and|but|while|whereas)\s+", line,
                                     flags=re.I):
                values = list(measure.finditer(sentence))
                if not values or not relation.fullmatch(sentence[:values[0].start()]):
                    continue
                if len(values) > 1:
                    return result("clarify", "Which count do you mean?")
                answers.setdefault(values[0][1].replace(",", ""), sentence)
        else:
            answers.setdefault(line.casefold(), line)
            if len(answers) == 2:
                break
    if not answers:
        return None
    if unit and len(answers) > 1:
        return result("conflict", "The saved lines give different counts. Which source should I use?")
    selected = list(answers.values())[:2]
    return result("library_based_unverified", "\n".join(selected), len(selected), topic)


def respond(question, prior, natural, docs, purpose, constructor):
    parsed = plan(question, prior)
    if not parsed:
        return result("clarify", "Which subject do you mean?")
    q, topic, unit, cue = parsed
    if topic:
        hit = from_documents(docs, purpose, topic, unit, cue)
        if hit:
            return hit
        if unit or cue:
            return result()
    # Preserve the Script 140 fallback order. Do not turn a partially matching
    # constructor answer or an empty evidence list into a fact.
    text = excerpt(natural.answer(q))
    if text and (not topic or set(purpose.terms(topic)).issubset(set(purpose.terms(text)))):
        return result("library_based_unverified", text, 1, topic)
    record = constructor.construct(q)
    evidence = record.get("evidence")
    text = excerpt(record.get("answer"))
    if (not text or record.get("status") == "knowledge_gap"
            or not isinstance(evidence, (list, tuple)) or not evidence):
        return result()
    if topic:
        wanted = set(purpose.terms(topic))
        statements = [text] + [excerpt(e.get("statement")) for e in evidence if isinstance(e, dict)]
        if not wanted or not any(wanted.issubset(set(purpose.terms(s))) for s in statements):
            return result()
    return result("library_based_unverified", text, len(evidence), topic)
