import json
import os
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(BASE_DIR, "progress.json")

SUBJECTS = [
    {
        "id": "abc",
        "title": "ABCD Letters",
        "icon": "🔤",
        "topics": [
            {"id": "a_e", "title": "A to E", "items": ["A - Apple 🍎", "B - Ball ⚽", "C - Cat 🐱", "D - Dog 🐶", "E - Elephant 🐘"]},
            {"id": "f_j", "title": "F to J", "items": ["F - Fish 🐟", "G - Grapes 🍇", "H - Hat 🎩", "I - Ice Cream 🍦", "J - Jellyfish 🪼"]},
            {"id": "k_o", "title": "K to O", "items": ["K - Kite 🪁", "L - Lion 🦁", "M - Moon 🌙", "N - Nest 🪺", "O - Owl 🦉"]},
            {"id": "p_t", "title": "P to T", "items": ["P - Penguin 🐧", "Q - Queen 👑", "R - Rocket 🚀", "S - Sun ☀️", "T - Tiger 🐯"]},
            {"id": "u_z", "title": "U to Z", "items": ["U - Umbrella ☂️", "V - Violin 🎻", "W - Whale 🐳", "X - Xylophone 🎵", "Y - Yo-yo 🪀", "Z - Zebra 🦓"]},
        ],
    },
    {
        "id": "numbers",
        "title": "123 Numbers",
        "icon": "🔢",
        "topics": [
            {"id": "count_1_5", "title": "Count 1 to 5", "items": [1, 2, 3, 4, 5]},
            {"id": "count_6_10", "title": "Count 6 to 10", "items": [6, 7, 8, 9, 10]},
        ],
    },
    {
        "id": "math",
        "title": "Math (+ - × ÷)",
        "icon": "➕",
        "topics": [
            {"id": "plus", "title": "Addition (+)", "problems": [{"a": 1, "b": 2, "op": "+"}, {"a": 2, "b": 3, "op": "+"}, {"a": 4, "b": 1, "op": "+"}]},
            {"id": "minus", "title": "Subtraction (-)", "problems": [{"a": 4, "b": 1, "op": "-"}, {"a": 5, "b": 2, "op": "-"}, {"a": 3, "b": 1, "op": "-"}]},
            {"id": "multiply", "title": "Multiplication (×)", "problems": [{"a": 2, "b": 3, "op": "×"}, {"a": 3, "b": 2, "op": "×"}, {"a": 2, "b": 4, "op": "×"}]},
            {"id": "divide", "title": "Division (÷)", "problems": [{"a": 6, "b": 2, "op": "÷"}, {"a": 8, "b": 4, "op": "÷"}, {"a": 9, "b": 3, "op": "÷"}]},
        ],
    },
]


def load_progress():
    if not os.path.exists(DATA_FILE):
        return {"completed": []}
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"completed": []}


def save_progress(data):
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


def search_knowledge(query):
    """Fetch summary and image from Wikipedia REST API (with fallback)."""
    q = query.strip()
    if not q:
        return {"title": "", "summary": "Please type something to search.", "image": None}

    headers = {"User-Agent": "SpaceIslandExplorer/1.0"}
    try:
        # 1. Search Wikipedia for the best matching page title
        search_url = (
            "https://en.wikipedia.org/w/api.php?action=opensearch&limit=1&format=json&search="
            + urllib.parse.quote(q)
        )
        req = urllib.request.Request(search_url, headers=headers)
        with urllib.request.urlopen(req, timeout=6) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        titles = data[1] if len(data) > 1 else []
        if titles:
            page_title = titles[0]
            summary_url = (
                "https://en.wikipedia.org/api/rest_v1/page/summary/"
                + urllib.parse.quote(page_title.replace(" ", "_"))
            )
            req2 = urllib.request.Request(summary_url, headers=headers)
            with urllib.request.urlopen(req2, timeout=6) as resp2:
                page = json.loads(resp2.read().decode("utf-8"))
            return {
                "title": page.get("title", page_title),
                "summary": page.get("extract", "No summary available."),
                "image": (page.get("thumbnail") or {}).get("source"),
            }
    except Exception:
        pass

    return {
        "title": q,
        "summary": f"Could not find an instant summary for \"{q}\". Try another word like 'Sun', 'Earth', 'Saturn', or 'Stars'!",
        "image": None,
    }


class SpaceIslandHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def _send_json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/subjects":
            self._send_json({"subjects": SUBJECTS})
            return
        if parsed.path == "/api/progress":
            self._send_json(load_progress())
            return
        if parsed.path == "/api/search":
            qs = parse_qs(parsed.query)
            q = qs.get("q", [""])[0]
            self._send_json(search_knowledge(q))
            return
        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/progress":
            length = int(self.headers.get("Content-Length", 0))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            try:
                body = json.loads(raw.decode("utf-8"))
            except Exception:
                self._send_json({"error": "Invalid JSON"}, status=400)
                return

            topic_id = body.get("topicId")
            progress = load_progress()
            if topic_id and topic_id not in progress["completed"]:
                progress["completed"].append(topic_id)
                save_progress(progress)
            self._send_json(progress)
            return

        self._send_json({"error": "Not found"}, status=404)


if __name__ == "__main__":
    port = 8081
    server = ThreadingHTTPServer(("127.0.0.1", port), SpaceIslandHandler)
    print(f"Space Island server running at http://127.0.0.1:{port}")
    server.serve_forever()
