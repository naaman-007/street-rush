import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SAVE_FILE = os.path.join(BASE_DIR, "save.json")
PORT = 8000

DEFAULT_DATA = {
    "high_score": 0,
    "total_coins": 0,
    "selected_car": "rally",
    "unlocked_cars": ["rally"],
}


def load_data():
    if not os.path.exists(SAVE_FILE):
        save_data(DEFAULT_DATA)
        return dict(DEFAULT_DATA)
    try:
        with open(SAVE_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        for key, value in DEFAULT_DATA.items():
            data.setdefault(key, value)
        return data
    except (json.JSONDecodeError, OSError):
        save_data(DEFAULT_DATA)
        return dict(DEFAULT_DATA)


def save_data(data):
    with open(SAVE_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


class StreetRushHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def log_message(self, format, *args):
        # Keep terminal clean
        pass

    def send_json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get("Content-Length", 0))
        if length == 0:
            return {}
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def do_GET(self):
        if self.path == "/api/data":
            self.send_json(load_data())
        else:
            super().do_GET()

    def do_POST(self):
        try:
            body = self.read_json()
        except json.JSONDecodeError:
            self.send_json({"error": "Invalid JSON"}, 400)
            return

        data = load_data()

        if self.path == "/api/save":
            score = max(0, int(body.get("score", 0)))
            coins = max(0, int(body.get("coins", 0)))
            if score > data["high_score"]:
                data["high_score"] = score
            data["total_coins"] += coins
            save_data(data)
            self.send_json(data)
            return

        if self.path == "/api/car":
            car = body.get("car", "rally")
            cost = max(0, int(body.get("cost", 0)))

            if car in data["unlocked_cars"]:
                data["selected_car"] = car
                save_data(data)
                self.send_json(data)
            elif data["total_coins"] >= cost:
                data["total_coins"] -= cost
                data["unlocked_cars"].append(car)
                data["selected_car"] = car
                save_data(data)
                self.send_json(data)
            else:
                self.send_json({"error": "Not enough coins"}, 400)
            return

        self.send_json({"error": "Not found"}, 404)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("0.0.0.0", PORT), StreetRushHandler)
    print("================================================")
    print(" STREET RUSH // Golden Hour Rally")
    print(f" Laptop: http://localhost:{PORT}")
    print(" Mobile: Open http://<your-laptop-IP>:8000 on same Wi-Fi")
    print(" Press Ctrl+C to stop")
    print("================================================")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
