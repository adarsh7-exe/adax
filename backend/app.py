from flask import Flask, jsonify, request, abort
from flask_cors import CORS
import sqlite3
import os

app = Flask(__name__)
CORS(app)

DB_PATH = os.path.join(os.path.dirname(__file__), "adax.db")

# ===== DATABASE SETUP =====
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    c = conn.cursor()
    c.executescript("""
        CREATE TABLE IF NOT EXISTS products (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            name          TEXT    NOT NULL,
            brand         TEXT    NOT NULL DEFAULT 'Adax',
            price         REAL    NOT NULL,
            stock_qty     INTEGER NOT NULL DEFAULT 0,
            category      TEXT    NOT NULL,
            image_url     TEXT,
            description   TEXT,
            created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS orders (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            items_json    TEXT    NOT NULL,
            subtotal      REAL    NOT NULL,
            gst_amount    REAL    NOT NULL,
            total         REAL    NOT NULL,
            status        TEXT    NOT NULL DEFAULT 'pending',
            created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        INSERT OR IGNORE INTO products (id, name, brand, price, stock_qty, category, image_url, description) VALUES
            (1, 'Velocity X1',     'Adax', 4999, 50, 'Running',     'assets/hero_shoe.png',  'Born to break records. Carbon-infused midsole.'),
            (2, 'Aura Low',        'Adax', 3499, 80, 'Lifestyle',   'assets/product_1.png',  'Pure white precision leather sneaker.'),
            (3, 'Kova High',       'Adax', 5999, 30, 'Premium',     'assets/product_2.png',  'Copper-forged silhouette high-top.'),
            (4, 'Zephyr Slip',     'Adax', 2799, 60, 'Casual',      'assets/product_4.png',  'Effortless all-day slip-on.'),
            (5, 'Kolhapuri Modern','Adax', 3299, 40, 'Traditional', 'assets/product_3.png',  'Artisan cutwork meets minimalist silhouette.'),
            (6, 'Mojari Luxe',     'Adax', 2899, 25, 'Traditional', 'assets/product_1.png',  'Embroidered silk toe, vegetable-tanned sole.'),
            (7, 'Jutti Noir',      'Adax', 2499, 35, 'Traditional', 'assets/product_4.png',  'Midnight black khussa with copper thread weaving.');
    """)
    conn.commit()
    conn.close()

# ===== ROUTES =====

@app.route("/api/products", methods=["GET"])
def get_products():
    """Fetch all products. Supports ?category= and ?in_stock=true filters."""
    category = request.args.get("category")
    in_stock = request.args.get("in_stock")
    conn = get_db()
    query = "SELECT * FROM products"
    params = []
    conditions = []
    if category:
        conditions.append("LOWER(category) = LOWER(?)")
        params.append(category)
    if in_stock == "true":
        conditions.append("stock_qty > 0")
    if conditions:
        query += " WHERE " + " AND ".join(conditions)
    rows = conn.execute(query, params).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route("/api/products/<int:product_id>", methods=["GET"])
def get_product(product_id):
    """Fetch a single product by ID."""
    conn = get_db()
    row = conn.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
    conn.close()
    if not row:
        abort(404, description=f"Product {product_id} not found.")
    return jsonify(dict(row))


@app.route("/api/order", methods=["POST"])
def place_order():
    """
    POST /api/order
    Body: { "items": [ { "product_id": 1, "qty": 2 }, ... ] }
    Returns total with 12% GST and stock check.
    """
    data = request.get_json(silent=True)
    if not data or "items" not in data or not isinstance(data["items"], list):
        abort(400, description="Request body must be JSON with an 'items' array.")

    conn = get_db()
    subtotal = 0.0
    order_items = []
    errors = []

    for item in data["items"]:
        pid = item.get("product_id")
        qty = item.get("qty", 1)
        if not pid or not isinstance(qty, int) or qty < 1:
            errors.append(f"Invalid item: {item}")
            continue
        row = conn.execute("SELECT * FROM products WHERE id = ?", (pid,)).fetchone()
        if not row:
            errors.append(f"Product ID {pid} not found.")
            continue
        if row["stock_qty"] < qty:
            errors.append(f"'{row['name']}' has only {row['stock_qty']} in stock (requested {qty}).")
            continue
        subtotal += row["price"] * qty
        order_items.append({"product_id": pid, "name": row["name"], "price": row["price"], "qty": qty})

    if errors:
        conn.close()
        return jsonify({"success": False, "errors": errors}), 422

    gst = round(subtotal * 0.12, 2)
    total = round(subtotal + gst, 2)

    import json
    conn.execute(
        "INSERT INTO orders (items_json, subtotal, gst_amount, total) VALUES (?, ?, ?, ?)",
        (json.dumps(order_items), subtotal, gst, total)
    )
    # Deduct stock
    for item in order_items:
        conn.execute("UPDATE products SET stock_qty = stock_qty - ? WHERE id = ?", (item["qty"], item["product_id"]))
    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "message": "Order placed successfully!",
        "breakdown": {
            "items": order_items,
            "subtotal": subtotal,
            "gst_12_percent": gst,
            "total": total,
            "currency": "INR"
        }
    }), 201


# ===== ERROR HANDLERS =====
@app.errorhandler(400)
def bad_request(e):
    return jsonify({"error": "Bad Request", "message": str(e.description)}), 400

@app.errorhandler(404)
def not_found(e):
    return jsonify({"error": "Not Found", "message": str(e.description)}), 404

@app.errorhandler(422)
def unprocessable(e):
    return jsonify({"error": "Unprocessable Entity", "message": str(e.description)}), 422

@app.errorhandler(500)
def server_error(e):
    return jsonify({"error": "Internal Server Error", "message": "Something went wrong. Please try again."}), 500


if __name__ == "__main__":
    init_db()
    print("✅ Adax API running at http://127.0.0.1:5000")
    app.run(debug=True, port=5000)
