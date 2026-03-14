import sqlite3

conn = sqlite3.connect("database.db")
cursor = conn.cursor()

# Tabla usuarios
cursor.execute("""
CREATE TABLE IF NOT EXISTS usuarios (
    cedula TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    correo TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    rol TEXT NOT NULL,
    activo INTEGER DEFAULT 1,
    firma TEXT,
    rostro TEXT,
    voz TEXT
)
""")

# Tabla cuentas
cursor.execute("""
CREATE TABLE IF NOT EXISTS cuentas (
    numero_cuenta TEXT PRIMARY KEY,
    cedula_usuario TEXT UNIQUE NOT NULL,
    saldo REAL DEFAULT 0,
    estado TEXT DEFAULT 'ACTIVA',
    FOREIGN KEY (cedula_usuario) REFERENCES usuarios(cedula)
)
""")

# Tabla transacciones
cursor.execute("""
CREATE TABLE IF NOT EXISTS transacciones (
    id_transaccion INTEGER PRIMARY KEY AUTOINCREMENT,
    cuenta_origen TEXT NOT NULL,
    cuenta_destino TEXT NOT NULL,
    monto REAL NOT NULL,
    descripcion TEXT,
    fecha TEXT NOT NULL,
    estado TEXT NOT NULL,
    tipo_autenticacion TEXT NOT NULL,
    FOREIGN KEY (cuenta_origen) REFERENCES cuentas(numero_cuenta),
    FOREIGN KEY (cuenta_destino) REFERENCES cuentas(numero_cuenta)
)
""")

# Crear usuario administrador inicial
cursor.execute("""
INSERT OR IGNORE INTO usuarios
(cedula, nombre, correo, password, rol, activo)
VALUES
('admin', 'Administrador', 'admin@bank.com', 'admin123', 'admin', 1)
""")

conn.commit()
conn.close()

print("Base de datos creada correctamente")