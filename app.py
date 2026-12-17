import random
import sqlite3
from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

SERVICES = ["Plumber", "Electrician", "Mason", "Carpenter", "Painter", "AC Mechanic"]
DB_PATH = "fixora.db"


def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS workers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            work TEXT NOT NULL,
            area TEXT NOT NULL,
            phone TEXT NOT NULL,
            price INTEGER NOT NULL,
            inspection_fee INTEGER NOT NULL DEFAULT 50,
            vehicle TEXT NOT NULL,
            exp TEXT NOT NULL,
            rating REAL NOT NULL DEFAULT 5.0,
            jobs INTEGER NOT NULL DEFAULT 0,
            is_online INTEGER NOT NULL DEFAULT 1
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            worker_id INTEGER,
            worker_name TEXT NOT NULL,
            work TEXT NOT NULL,
            base_price INTEGER NOT NULL,
            inspection_fee INTEGER NOT NULL,
            emergency_fee INTEGER NOT NULL,
            total_price INTEGER NOT NULL,
            customer_name TEXT NOT NULL,
            address TEXT NOT NULL,
            payment TEXT NOT NULL,
            status TEXT NOT NULL,
            otp TEXT NOT NULL,
            rating REAL
        )
    """)
    conn.commit()
    conn.close()


init_db()


@app.route("/")
def home():
    return render_template("index.html", services=SERVICES)


@app.route("/api/state", methods=["GET"])
def get_state():
    service = request.args.get("service", "Plumber")
    area = request.args.get("area", "").strip().lower()
    max_price = request.args.get("max_price", "1500")
    ignore_budget = request.args.get("ignore_budget", "false").lower() == "true"
    urgent = request.args.get("urgent", "false").lower() == "true"

    try:
        max_price_val = int(max_price)
    except ValueError:
        max_price_val = 1500

    emergency_fee = 100 if urgent else 0

    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("SELECT * FROM workers ORDER BY id DESC")
    all_workers = [dict(row) for row in cur.fetchall()]

    matched = []
    for w in all_workers:
        est_total = int(w["price"]) + int(w["inspection_fee"]) + emergency_fee
        if (
            w["is_online"] == 1
            and w["work"] == service
            and (not area or area in w["area"].lower())
            and (ignore_budget or est_total <= max_price_val)
        ):
            w_item = dict(w)
            w_item["emergency_fee"] = emergency_fee
            w_item["total_price"] = est_total
            matched.append(w_item)

    cur.execute("SELECT * FROM bookings ORDER BY id DESC")
    bookings = [dict(row) for row in cur.fetchall()]

    active_booking = next((b for b in bookings if b["status"] == "Booked"), None)

    conn.close()

    return jsonify({
        "services": SERVICES,
        "all_workers_count": len(all_workers),
        "workers": matched,
        "all_workers": all_workers,
        "bookings": bookings,
        "active_booking": active_booking,
    })


@app.route("/api/workers", methods=["POST"])
def add_worker():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    work = str(data.get("work", "Plumber")).strip()
    area = str(data.get("area", "")).strip()
    phone = str(data.get("phone", "")).strip()
    vehicle = str(data.get("vehicle", "Bike")).strip()
    exp = str(data.get("exp", "")).strip() or "Experienced"

    try:
        price = int(data.get("price", 400))
        inspection_fee = int(data.get("inspection_fee", 50))
    except (ValueError, TypeError):
        return jsonify({"status": "error", "message": "Invalid price or inspection fee."}), 400

    if not name or not area or not phone:
        return jsonify({"status": "error", "message": "Please fill Full Name, Work Area, and Phone Number."}), 400

    if work not in SERVICES:
        work = SERVICES[0]

    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO workers (name, work, area, phone, price, inspection_fee, vehicle, exp, rating, jobs, is_online)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 5.0, 0, 1)
    """, (name, work, area, phone, price, inspection_fee, vehicle, exp))
    conn.commit()
    conn.close()

    return jsonify({"status": "success", "message": f"{name} has been registered on Fixora under {work} and is now Available."})


@app.route("/api/workers/<int:worker_id>/duty", methods=["POST"])
def toggle_duty(worker_id):
    data = request.get_json(silent=True) or {}
    is_online = 1 if data.get("is_online") else 0

    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("UPDATE workers SET is_online = ? WHERE id = ?", (is_online, worker_id))
    conn.commit()
    conn.close()

    return jsonify({"status": "success", "is_online": is_online})


@app.route("/api/bookings", methods=["POST"])
def create_booking():
    data = request.get_json(silent=True) or {}
    worker_id = data.get("worker_id")
    customer_name = str(data.get("customer_name", "")).strip()
    address = str(data.get("address", "")).strip()
    payment = str(data.get("payment", "Cash")).strip()
    urgent = bool(data.get("urgent", False))
    emergency_fee = 100 if urgent else 0

    if not customer_name or not address:
        return jsonify({"status": "error", "message": "Please enter Your Name and Address before booking."}), 400

    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM workers WHERE id = ?", (worker_id,))
    worker = cur.fetchone()

    if not worker:
        conn.close()
        return jsonify({"status": "error", "message": "Worker not found."}), 404

    base_price = int(worker["price"])
    inspection_fee = int(worker["inspection_fee"])
    total_price = base_price + inspection_fee + emergency_fee
    otp = str(random.randint(1000, 9999))

    cur.execute("""
        INSERT INTO bookings (
            worker_id, worker_name, work, base_price, inspection_fee, emergency_fee,
            total_price, customer_name, address, payment, status, otp, rating
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Booked', ?, NULL)
    """, (
        worker["id"], worker["name"], worker["work"], base_price, inspection_fee,
        emergency_fee, total_price, customer_name, address, payment, otp
    ))
    booking_id = cur.lastrowid
    conn.commit()
    conn.close()

    return jsonify({
        "status": "success",
        "booking_id": booking_id,
        "otp": otp,
        "message": f"Booking Confirmed! {worker['name']} has been assigned."
    })


@app.route("/api/bookings/<int:booking_id>/complete", methods=["POST"])
def complete_booking(booking_id):
    data = request.get_json(silent=True) or {}
    try:
        rating_val = float(data.get("rating", 5.0))
    except (ValueError, TypeError):
        rating_val = 5.0

    rating_val = max(1.0, min(5.0, rating_val))

    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT worker_id FROM bookings WHERE id = ?", (booking_id,))
    row = cur.fetchone()
    if not row:
        conn.close()
        return jsonify({"status": "error", "message": "Booking not found."}), 404

    worker_id = row["worker_id"]
    cur.execute("UPDATE bookings SET status = 'Completed', rating = ? WHERE id = ?", (rating_val, booking_id))

    cur.execute("SELECT rating, jobs FROM workers WHERE id = ?", (worker_id,))
    w_row = cur.fetchone()
    if w_row:
        old_rating = float(w_row["rating"])
        old_jobs = int(w_row["jobs"])
        new_jobs = old_jobs + 1
        new_rating = round(((old_rating * old_jobs) + rating_val) / new_jobs, 1) if old_jobs > 0 else round(rating_val, 1)
        cur.execute("UPDATE workers SET rating = ?, jobs = ? WHERE id = ?", (new_rating, new_jobs, worker_id))

    conn.commit()
    conn.close()

    return jsonify({"status": "success", "message": "Work completed and rating saved!"})


@app.route("/api/bookings/<int:booking_id>/cancel", methods=["POST"])
def cancel_booking(booking_id):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("UPDATE bookings SET status = 'Cancelled' WHERE id = ?", (booking_id,))
    conn.commit()
    conn.close()

    return jsonify({"status": "success", "message": "Booking cancelled."})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)