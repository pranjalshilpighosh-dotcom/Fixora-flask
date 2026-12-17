import os
import random
import sqlite3
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fixora.db")
SERVICES = ["Plumber", "Electrician", "Mason", "Carpenter", "Painter", "AC Mechanic"]


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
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
            otp INTEGER NOT NULL,
            status TEXT NOT NULL,
            rating REAL
        )
    """)
    conn.commit()
    conn.close()


init_db()


@app.route("/")
def home():
    return render_template("index.html", services=SERVICES)


@app.route("/api/workers", methods=["GET"])
def api_get_workers():
    conn = get_db()
    rows = [dict(r) for r in conn.execute("SELECT * FROM workers ORDER BY id DESC").fetchall()]
    conn.close()
    return jsonify(rows)


@app.route("/api/workers", methods=["POST"])
def api_add_worker():
    data = request.get_json() or {}
    name = str(data.get("name", "")).strip()
    work = str(data.get("work", "Plumber")).strip()
    area = str(data.get("area", "")).strip()
    phone = str(data.get("phone", "")).strip()
    vehicle = str(data.get("vehicle", "Bike")).strip()
    exp = str(data.get("exp", "")).strip() or "Experienced"
    price = int(data.get("price", 400))
    inspection_fee = int(data.get("inspection_fee", 50))

    if not name or not area or not phone:
        return jsonify({"error": "Please fill Full Name, Work Area, and Phone Number."}), 400

    conn = get_db()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO workers (name, work, area, phone, price, inspection_fee, vehicle, exp, rating, jobs, is_online)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 5.0, 0, 1)
    """, (name, work, area, phone, price, inspection_fee, vehicle, exp))
    conn.commit()
    new_id = cur.lastrowid
    conn.close()
    return jsonify({"id": new_id, "message": f"{name} has been registered under {work} and is now Available."})


@app.route("/api/workers/<int:worker_id>/toggle", methods=["POST"])
def api_toggle_worker(worker_id):
    data = request.get_json() or {}
    is_online = 1 if data.get("is_online") else 0
    conn = get_db()
    conn.execute("UPDATE workers SET is_online = ? WHERE id = ?", (is_online, worker_id))
    conn.commit()
    conn.close()
    return jsonify({"ok": True, "is_online": is_online})


@app.route("/api/bookings", methods=["GET"])
def api_get_bookings():
    conn = get_db()
    rows = [dict(r) for r in conn.execute("SELECT * FROM bookings ORDER BY id DESC").fetchall()]
    conn.close()
    return jsonify(rows)


@app.route("/api/bookings", methods=["POST"])
def api_create_booking():
    data = request.get_json() or {}
    worker_id = data.get("worker_id")
    customer_name = str(data.get("customer_name", "")).strip()
    address = str(data.get("address", "")).strip()
    payment = str(data.get("payment", "Cash")).strip()
    urgent = bool(data.get("urgent", False))

    if not customer_name or not address:
        return jsonify({"error": "Please enter Your Name and Address before booking."}), 400

    conn = get_db()
    worker = conn.execute("SELECT * FROM workers WHERE id = ?", (worker_id,)).fetchone()
    if not worker:
        conn.close()
        return jsonify({"error": "Worker not found."}), 404

    w = dict(worker)
    emergency_fee = 100 if urgent else 0
    total_price = w["price"] + w["inspection_fee"] + emergency_fee
    otp = random.randint(1000, 9999)

    cur = conn.cursor()
    cur.execute("""
        INSERT INTO bookings (
            worker_id, worker_name, work, base_price, inspection_fee, emergency_fee,
            total_price, customer_name, address, payment, otp, status, rating
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Booked', NULL)
    """, (
        w["id"], w["name"], w["work"], w["price"], w["inspection_fee"],
        emergency_fee, total_price, customer_name, address, payment, otp
    ))
    booking_id = cur.lastrowid
    conn.commit()
    conn.close()

    return jsonify({
        "booking_id": booking_id,
        "worker": w,
        "total_price": total_price,
        "otp": otp,
        "message": f"Booking Confirmed! {w['name']} has been assigned."
    })


@app.route("/api/bookings/<int:booking_id>/complete", methods=["POST"])
def api_complete_booking(booking_id):
    data = request.get_json() or {}
    rating_val = float(data.get("rating", 5.0))

    conn = get_db()
    booking = conn.execute("SELECT worker_id FROM bookings WHERE id = ?", (booking_id,)).fetchone()
    conn.execute("UPDATE bookings SET status = 'Completed', rating = ? WHERE id = ?", (rating_val, booking_id))

    if booking:
        w_id = booking["worker_id"]
        w_row = conn.execute("SELECT rating, jobs FROM workers WHERE id = ?", (w_id,)).fetchone()
        if w_row:
            old_rating, old_jobs = w_row["rating"], w_row["jobs"]
            new_jobs = old_jobs + 1
            new_rating = round(((old_rating * old_jobs) + rating_val) / new_jobs, 1) if old_jobs > 0 else round(rating_val, 1)
            conn.execute("UPDATE workers SET rating = ?, jobs = ? WHERE id = ?", (new_rating, new_jobs, w_id))

    conn.commit()
    conn.close()
    return jsonify({"ok": True, "message": "Work completed and rating saved!"})


@app.route("/api/bookings/<int:booking_id>/cancel", methods=["POST"])
def api_cancel_booking(booking_id):
    conn = get_db()
    conn.execute("UPDATE bookings SET status = 'Cancelled' WHERE id = ?", (booking_id,))
    conn.commit()
    conn.close()
    return jsonify({"ok": True, "message": "Booking cancelled."})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)))
