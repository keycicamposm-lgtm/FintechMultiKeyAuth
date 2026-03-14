from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import sqlite3
import os
import base64
from datetime import datetime

app = Flask(__name__)
CORS(app)

DATABASE = "database.db"
UPLOAD_FOLDER = os.path.join("static", "uploads")
FIRMAS_FOLDER = os.path.join(UPLOAD_FOLDER, "firmas")
ROSTROS_FOLDER = os.path.join(UPLOAD_FOLDER, "rostros")
VOCES_FOLDER = os.path.join(UPLOAD_FOLDER, "voces")

SALDO_INICIAL = 250000


def init_folders():
    os.makedirs(FIRMAS_FOLDER, exist_ok=True)
    os.makedirs(ROSTROS_FOLDER, exist_ok=True)
    os.makedirs(VOCES_FOLDER, exist_ok=True)


def get_db_connection():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def generar_numero_cuenta(cedula):
    return f"CR001{cedula}"


def guardar_base64_archivo(data_url, destino):
    if "," not in data_url:
        raise ValueError("Formato base64 inválido")

    _, encoded = data_url.split(",", 1)
    binary_data = base64.b64decode(encoded)

    with open(destino, "wb") as f:
        f.write(binary_data)


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/login")
def login_page():
    return render_template("login.html")


@app.route("/registro")
def registro_page():
    return render_template("registro.html")


@app.route("/perfil")
def perfil_page():
    return render_template("perfil.html")


@app.route("/transaccion")
def transaccion_page():
    return render_template("transaccion.html")


@app.route("/autenticacion")
def autenticacion_page():
    return render_template("autenticacion.html")


@app.route("/api/registro", methods=["POST"])
def registrar_usuario():
    try:
        data = request.get_json()

        cedula = data.get("cedula", "").strip()
        nombre = data.get("nombre", "").strip()
        correo = data.get("correo", "").strip()
        password = data.get("password", "").strip()

        firma = data.get("firma")
        rostro = data.get("rostro")
        voz = data.get("voz")

        if not cedula or not nombre or not correo or not password:
            return jsonify({"success": False, "message": "Faltan datos obligatorios"}), 400

        if not firma or not rostro or not voz:
            return jsonify({"success": False, "message": "Debe completar firma, rostro y voz"}), 400

        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute("SELECT cedula FROM usuarios WHERE cedula = ?", (cedula,))
        usuario_existente = cursor.fetchone()

        if usuario_existente:
            conn.close()
            return jsonify({"success": False, "message": "Ya existe un usuario con esa cédula"}), 400

        cursor.execute("SELECT correo FROM usuarios WHERE correo = ?", (correo,))
        correo_existente = cursor.fetchone()

        if correo_existente:
            conn.close()
            return jsonify({"success": False, "message": "Ya existe un usuario con ese correo"}), 400

        numero_cuenta = generar_numero_cuenta(cedula)

        firma_path = os.path.join(FIRMAS_FOLDER, f"{cedula}_firma.png")
        rostro_path = os.path.join(ROSTROS_FOLDER, f"{cedula}_rostro.png")
        voz_path = os.path.join(VOCES_FOLDER, f"{cedula}_voz.webm")

        guardar_base64_archivo(firma, firma_path)
        guardar_base64_archivo(rostro, rostro_path)
        guardar_base64_archivo(voz, voz_path)

        firma_db = "/" + firma_path.replace("\\", "/")
        rostro_db = "/" + rostro_path.replace("\\", "/")
        voz_db = "/" + voz_path.replace("\\", "/")

        cursor.execute("""
            INSERT INTO usuarios
            (cedula, nombre, correo, password, rol, activo, firma, rostro, voz)
            VALUES (?, ?, ?, ?, 'usuario', 1, ?, ?, ?)
        """, (cedula, nombre, correo, password, firma_db, rostro_db, voz_db))

        cursor.execute("""
            INSERT INTO cuentas
            (numero_cuenta, cedula_usuario, saldo, estado)
            VALUES (?, ?, ?, 'ACTIVA')
        """, (numero_cuenta, cedula, SALDO_INICIAL))

        conn.commit()
        conn.close()

        return jsonify({
            "success": True,
            "message": "Usuario registrado correctamente",
            "usuario": {
                "cedula": cedula,
                "nombre": nombre,
                "correo": correo,
                "numero_cuenta": numero_cuenta,
                "saldo": SALDO_INICIAL,
                "firma": firma_db,
                "rostro": rostro_db,
                "voz": voz_db
            }
        }), 201

    except Exception as e:
        return jsonify({"success": False, "message": f"Error en registro: {str(e)}"}), 500


@app.route("/api/transaccion", methods=["POST"])
def ejecutar_transaccion():

    data = request.json

    cuenta_origen = data["cuenta_origen"]
    cuenta_destino = data["cuenta_destino"]
    monto = float(data["monto"])
    descripcion = data.get("descripcion", "")

    conn = sqlite3.connect("database.db")
    cursor = conn.cursor()

    # verificar cuenta origen
    cursor.execute(
        "SELECT saldo FROM cuentas WHERE numero_cuenta=?",
        (cuenta_origen,)
    )

    origen = cursor.fetchone()

    if not origen:
        return jsonify({"error": "Cuenta origen no existe"}), 400

    saldo_origen = origen[0]

    if saldo_origen < monto:
        return jsonify({"error": "Saldo insuficiente"}), 400

    # verificar cuenta destino
    cursor.execute(
        "SELECT saldo FROM cuentas WHERE numero_cuenta=?",
        (cuenta_destino,)
    )

    destino = cursor.fetchone()

    if not destino:
        return jsonify({"error": "Cuenta destino no existe"}), 400

    saldo_destino = destino[0]

    nuevo_origen = saldo_origen - monto
    nuevo_destino = saldo_destino + monto

    # actualizar cuentas
    cursor.execute(
        "UPDATE cuentas SET saldo=? WHERE numero_cuenta=?",
        (nuevo_origen, cuenta_origen)
    )

    cursor.execute(
        "UPDATE cuentas SET saldo=? WHERE numero_cuenta=?",
        (nuevo_destino, cuenta_destino)
    )

    # registrar transacción
    cursor.execute("""
        INSERT INTO transacciones
        (cuenta_origen, cuenta_destino, monto, descripcion, fecha, estado, tipo_autenticacion)
        VALUES (?, ?, ?, ?, datetime('now'), ?, ?)
    """, (
        cuenta_origen,
        cuenta_destino,
        monto,
        descripcion,
        "APROBADA",
        "NINGUNA"
    ))

    conn.commit()
    conn.close()

    return jsonify({
        "mensaje": "Transacción realizada",
        "saldo_actual": nuevo_origen
    })

@app.route("/api/transacciones/<cuenta>")
def historial_transacciones(cuenta):

    conn = sqlite3.connect("database.db")
    cursor = conn.cursor()

    cursor.execute("""
        SELECT cuenta_origen, cuenta_destino, monto, descripcion, fecha, estado
        FROM transacciones
        WHERE cuenta_origen=? OR cuenta_destino=?
        ORDER BY fecha DESC
    """, (cuenta, cuenta))

    rows = cursor.fetchall()

    conn.close()

    transacciones = []

    for r in rows:
        transacciones.append({
            "origen": r[0],
            "destino": r[1],
            "monto": r[2],
            "descripcion": r[3],
            "fecha": r[4],
            "estado": r[5]
        })

    return jsonify(transacciones)
@app.route("/api/login", methods=["POST"])
def login_usuario():
    try:
        data = request.get_json()

        cedula = data.get("cedula", "").strip()
        password = data.get("password", "").strip()

        if not cedula or not password:
            return jsonify({
                "success": False,
                "message": "Debe ingresar cédula y contraseña"
            }), 400

        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT u.cedula, u.nombre, u.correo, u.password, u.rol, u.activo,
                   u.firma, u.rostro, u.voz,
                   c.numero_cuenta, c.saldo, c.estado
            FROM usuarios u
            LEFT JOIN cuentas c ON u.cedula = c.cedula_usuario
            WHERE u.cedula = ?
        """, (cedula,))

        user = cursor.fetchone()
        conn.close()

        if not user:
            return jsonify({
                "success": False,
                "message": "Usuario no encontrado"
            }), 404

        if user["password"] != password:
            return jsonify({
                "success": False,
                "message": "Cédula o contraseña incorrecta"
            }), 401

        if user["activo"] != 1:
            return jsonify({
                "success": False,
                "message": "El usuario está inactivo"
            }), 403

        return jsonify({
            "success": True,
            "message": "Inicio de sesión correcto",
            "usuario": {
                "cedula": user["cedula"],
                "nombre": user["nombre"],
                "correo": user["correo"],
                "rol": user["rol"],
                "firma": user["firma"],
                "rostro": user["rostro"],
                "voz": user["voz"],
                "numero_cuenta": user["numero_cuenta"],
                "saldo": user["saldo"],
                "estado_cuenta": user["estado"]
            }
        }), 200

    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"Error en login: {str(e)}"
        }), 500
    
@app.route("/api/perfil/<cedula>")
def obtener_perfil(cedula):
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT u.cedula, u.nombre, u.correo,
               u.firma, u.rostro, u.voz,
               c.numero_cuenta, c.saldo
        FROM usuarios u
        JOIN cuentas c ON u.cedula = c.cedula_usuario
        WHERE u.cedula = ?
    """, (cedula,))

    user = cursor.fetchone()
    conn.close()

    if user:
        return jsonify({
            "cedula": user["cedula"],
            "nombre": user["nombre"],
            "correo": user["correo"],
            "firma": user["firma"],
            "rostro": user["rostro"],
            "voz": user["voz"],
            "cuenta": user["numero_cuenta"],
            "saldo": user["saldo"]
        })

    return jsonify({"error": "Usuario no encontrado"}), 404
    
if __name__ == "__main__":
    init_folders()
    app.run(debug=True)
