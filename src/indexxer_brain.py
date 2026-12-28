"""Owner-local Indexxer entry point. Run with python3 -I -B -S."""
import ast
import contextlib
import datetime
from fractions import Fraction
import hashlib
import html
import itertools
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from types import SimpleNamespace

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE / "bubbles141")]
import indexxer as ix
from infinity_runtime import route, feed_job, apply_job
from engine import read_only
from bubbles_141 import local_env
from recall import BadInput, clean_input, excerpt, from_documents, plan, result

CARD = re.compile(r"build (?:a |an )?(?:quick )?card (?:about|for) (.+)", re.I)


def calculate(expr):
    if len(expr) > 160 or re.search(r"\d{25}", expr):
        raise BadInput

    def value(node):
        if isinstance(node, ast.Constant) and type(node.value) is int:
            return Fraction(node.value)
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub)):
            a = value(node.operand)
            return -a if isinstance(node.op, ast.USub) else a
        if isinstance(node, ast.BinOp) and isinstance(node.op, (ast.Add, ast.Sub, ast.Mult, ast.Div)):
            a, b = value(node.left), value(node.right)
            if isinstance(node.op, ast.Add):
                return a + b
            if isinstance(node.op, ast.Sub):
                return a - b
            if isinstance(node.op, ast.Mult):
                return a * b
            return a / b
        raise BadInput

    return str(value(ast.parse(expr, mode="eval").body))


def terms(text):
    return re.findall(r"\w+", text.casefold())


def indexed(topic, limit):
    import document_recall
    engine = ix.PrimaryIndexxerEngine(max_documents=limit)
    lines = {}
    for n, row in enumerate(itertools.islice(document_recall.recall(topic, limit), limit)):
        line = excerpt(row.get("content"))
        if not line or not terms(line):
            continue
        key = f"row{n}"
        body = " ".join(terms(line))
        provenance = ix.make_provenance(
            source="phone", actor="bubbles",
            recorded_at=datetime.datetime.now(datetime.timezone.utc).isoformat(),
            source_ref="local:" + hashlib.sha256(line.encode()).hexdigest(),
            config={}, subject=ix._document_subject(key, {"body": body}))
        engine.add_document(key, body, provenance)
        lines[key] = line
    if not lines:
        return []
    meta = ix.MetaIndexxerEngine()
    meta.add_manifest("phone", engine.export_manifest())
    meta.verify_inventory()
    hits = {m["doc_id"] for m in engine.search_phrase(" ".join(terms(topic)))}
    return [dict(content=line) for k, line in lines.items() if k in hits]


def lookup(q, prior):
    parsed = plan(q, prior)
    if not parsed:
        return result("clarify", "Which subject do you mean?")
    _, topic, unit, cue = parsed
    if not topic:
        topic = q
    if not terms(topic):
        raise BadInput
    lab = Path.home().resolve() / "omni-index-lab"
    module = lab / "document_recall.py"
    if lab.is_symlink() or module.is_symlink() or not module.is_file():
        raise FileNotFoundError
    os.chdir(lab)
    with open(os.devnull, "w") as quiet, contextlib.redirect_stdout(quiet), contextlib.redirect_stderr(quiet):
        read_only(lab)
        sys.path.append(str(lab))
        return from_documents(SimpleNamespace(recall=indexed), SimpleNamespace(terms=terms),
                              topic, unit, cue) or result()


def build_card(topic, answer):
    # The only writable target is a newly created, private directory.
    root = Path(tempfile.mkdtemp(dir=Path.home(), prefix="bubbles-card-"))
    target = root / "card.html"
    target.write_text("<!doctype html><meta charset=utf-8><meta name=viewport "
                      "content='width=device-width,initial-scale=1'><style>"
                      "body{background:#102637;color:#edf5f3;font:20px/1.6 sans-serif;"
                      "max-width:34em;margin:8% auto;padding:1em}small{color:#97eacf}"
                      "</style><main>BODY</main>")
    body = ("<small>Infinity · Bubbles / Local evidence · Unverified</small><h1>" +
            html.escape(topic) + "</h1><p>" + html.escape(answer) + "</p>")
    expected = target.read_text().replace("BODY", body)
    digest = hashlib.sha256(expected.encode()).hexdigest()
    check = [sys.executable, "-I", "-B", "-S", "-c",
             "import hashlib,sys;sys.exit(hashlib.sha256(open('card.html','rb').read()).hexdigest()!=sys.argv[1])",
             digest]
    job, _ = feed_job(root, target.name, "BODY", body, check)
    if not job or apply_job(root, job) != "applied" or target.read_text() != expected:
        raise RuntimeError
    return str(target.relative_to(Path.home()))


def english_math(question):
    number = r"(-?[0-9]{1,24})"
    for verb, join, op in (("multiply", "by", "*"), ("divide", "by", "/"),
                           ("add", "and", "+"), ("subtract", "from", "-")):
        m = re.fullmatch(fr"{verb} {number} {join} {number}", question, re.I)
        if m:
            a, b = m.groups()
            return b + op + a if verb == "subtract" else a + op + b
    words = {"plus": "+", "minus": "-", "times": "*", "multiplied by": "*",
             "divided by": "/", "percent of": "/100*"}
    for phrase, op in words.items():
        m = re.fullmatch(fr"{number} {phrase} {number}", question, re.I)
        if m:
            return m[1] + op + m[2]
    return question


def build_calculator():
    # Only the reviewed arithmetic function is copied. No prompt enters source.
    import inspect
    chain = [s["color"] for s in route("build calculator code")]
    if "green" not in chain:
        raise RuntimeError
    root = Path(tempfile.mkdtemp(dir=Path.home(), prefix="bubbles-math-"))
    target = root / "calculator.py"
    target.write_text("""import ast
import re
import sys
from fractions import Fraction

class BadInput(Exception):
    pass

# INSERT_ARITHMETIC

if __name__ == "__main__":
    if sys.argv[1:] == ["--test"]:
        if calculate("(13+25)*2") != "76" or calculate("7/2") != "7/2":
            sys.exit(1)
        try:
            calculate("2**100")
        except BadInput:
            sys.exit(0)
        sys.exit(1)
    for line in sys.stdin:
        try:
            print(calculate(line.strip()))
        except (BadInput, SyntaxError, ZeroDivisionError, ValueError):
            print("Invalid expression")
""")
    check = [sys.executable, "-I", "-B", "-S", target.name, "--test"]
    job, _ = feed_job(root, target.name, "# INSERT_ARITHMETIC",
                      inspect.getsource(calculate), check)
    if not job or apply_job(root, job) != "applied":
        raise RuntimeError
    path = str(target.relative_to(Path.home()))
    return dict(result("built_local", "Tested. Run python3 -I -S ~/" + path),
                route=chain, artifact=path)


def answer(q, prior):
    q = clean_input(q).rstrip("?").strip()
    prior = clean_input(prior, 240)
    if not q:
        raise BadInput
    expr = re.sub(r"^(?:what is|calculate|compute)\s+", "", q, flags=re.I)
    if re.fullmatch(r"build (?:a )?(?:standalone )?calculator", q, re.I):
        return build_calculator()
    expr = english_math(expr)
    if re.fullmatch(r"[0-9 ()+*/-]+", expr) and re.search(r"[+*/-]", expr):
        return result("calculated", calculate(expr))
    card = CARD.fullmatch(q)
    if re.match(r"^(build|fix|implement|deploy|run|delete)\b", q, re.I) and not card:
        return dict(result("needs_spec", "Try Build a calculator or Build a card about <topic>. No code ran."),
                    route=[s["color"] for s in route(q)])
    prompt = "Tell me about " + card[1] if card else q
    data = json.dumps(dict(question=prompt, prior=prior))
    proc = subprocess.run([sys.executable, "-I", "-B", "-S", __file__, "_lookup"],
                          input=data, text=True, capture_output=True, check=True,
                          env=local_env(), timeout=18)
    item = json.loads(proc.stdout)
    if card and item["status"] == "library_based_unverified":
        chain = [s["color"] for s in route("build card import evidence")]
        if "green" not in chain:
            raise RuntimeError
        path = build_card(item["topic"], clean_input_for_card(item["reply"]))
        return dict(result("built_local", "Created and tested ~/" + path, item["evidence"], item["topic"]),
                    artifact=path, route=chain)
    return item


def clean_input_for_card(text):
    if not isinstance(text, str) or not text or len(text) > 1801:
        raise BadInput
    return "\n".join(clean_input(line) for line in text.splitlines())


def dispatch(q, prior):
    try:
        return answer(q, prior)
    except (BadInput, SyntaxError, ZeroDivisionError):
        return result("invalid_input", "Use a short question or integer arithmetic with + - * /.")
    except Exception:
        return result("unavailable", "Check the local phone modules and storage.")


if __name__ == "__main__":
    os.umask(0o077)
    if sys.argv[1:] == ["chat"]:
        prior = ""
        while True:
            try:
                q = input("YOU> ")
            except (EOFError, KeyboardInterrupt):
                break
            if q == "/exit":
                break
            if q == "/reset":
                prior = ""
                continue
            item = dispatch(q, prior)
            prior = item["topic"]
            print("BUBBLES", item["status"], item["reply"])
    elif sys.argv[1:] in (["ask"], ["_lookup"]):
        req = json.loads(sys.stdin.buffer.read(16385))
        fn = lookup if sys.argv[1] == "_lookup" else dispatch
        print(json.dumps(fn(req["question"], req.get("prior", ""))))
    else:
        sys.exit("Use chat or ask.")
