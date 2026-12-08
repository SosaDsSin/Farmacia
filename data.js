/*
 * Farmacia Spalvieri - capa de datos para el sitio estático.
 * Guarda toda la información en localStorage del navegador.
 */
(function (global) {
    'use strict';

    const STORAGE_KEY = 'farmacia_spalvieri_v1';
    const SESSION_KEY = 'farmacia_spalvieri_sesion_v1';
    const VERSION = 1;

    let memoria = null;
    let memoriaSesion = null;

    // -----------------------------------------------------------------------
    // Utilidades
    // -----------------------------------------------------------------------
    function pad(numero) {
        return String(numero).padStart(2, '0');
    }

    function todayLocal() {
        const fecha = new Date();
        return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}`;
    }

    function nowLocal() {
        const fecha = new Date();
        return `${todayLocal()} ${pad(fecha.getHours())}:${pad(fecha.getMinutes())}:${pad(fecha.getSeconds())}`;
    }

    function randomSalt() {
        const bytes = new Uint8Array(16);
        if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
            global.crypto.getRandomValues(bytes);
        } else {
            for (let i = 0; i < bytes.length; i += 1) {
                bytes[i] = Math.floor(Math.random() * 256);
            }
        }
        return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    }

    // Hash local (no criptográfico). Alcanza para una demo educativa:
    // los datos viven en el navegador y no se envían a ningún servidor.
    function simpleHash(texto) {
        let h1 = 0x811c9dc5;
        let h2 = 0x1000193;

        for (let i = 0; i < texto.length; i += 1) {
            const codigo = texto.charCodeAt(i);
            h1 = Math.imul(h1 ^ codigo, 0x01000193);
            h2 = Math.imul(h2 ^ codigo, 0x85ebca6b);
        }

        h1 = Math.imul(h1 ^ (h1 >>> 16), 0x7feb352d);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 0x846ca68b);

        return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
    }

    function hashPassword(password, salt) {
        const sal = salt || randomSalt();
        let hash = simpleHash(`${sal}:${password}`);

        for (let i = 0; i < 300; i += 1) {
            hash = simpleHash(`${hash}:${sal}:${password}`);
        }

        return `local$${sal}$${hash}`;
    }

    function verifyPassword(password, stored) {
        const partes = String(stored || '').split('$');
        if (partes.length !== 3 || partes[0] !== 'local' || !partes[1] || !partes[2]) {
            return false;
        }
        return hashPassword(password, partes[1]).split('$')[2] === partes[2];
    }

    function leerSession() {
        try {
            const raw = global.localStorage.getItem(SESSION_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return memoriaSesion;
        }
    }

    function guardarSession(valor) {
        memoriaSesion = valor;
        try {
            if (valor) {
                global.localStorage.setItem(SESSION_KEY, JSON.stringify(valor));
            } else {
                global.localStorage.removeItem(SESSION_KEY);
            }
        } catch {
            // Sin localStorage: la sesión queda solo en memoria.
        }
    }

    function guardar() {
        memoria = data;
        try {
            global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch {
            // Sin localStorage: los datos quedan solo en memoria.
        }
    }

    // -----------------------------------------------------------------------
    // Datos iniciales
    // -----------------------------------------------------------------------
    const productosBase = [
        ['Ibuprofeno 400mg', 'Antiinflamatorio y analgésico. Alivia dolores musculares, de cabeza y fiebre.', 250.0, 50, 0, 'ibuprofreno-400-mg.webp'],
        ['Paracetamol 500mg', 'Analgésico y antifebril. Ideal para dolores leves y moderados.', 180.0, 100, 0, 'paracetamol-bayer-500-mg-x-30-comprimidos.jpg'],
        ['Amoxicilina 500mg', 'Antibiótico de amplio espectro para infecciones bacterianas.', 450.0, 30, 1, 'amoxicilina-bluemedical-500-mg.jpg'],
        ['Omeprazol 20mg', 'Protector gástrico. Trata úlceras y reflujo gastroesofágico.', 320.0, 40, 0, 'omeprazol-20-mg.jpg'],
        ['Clonazepam 2mg', 'Ansiolítico para trastornos de ansiedad y convulsiones.', 280.0, 20, 1, ''],
        ['Loratadina 10mg', 'Antialérgico para rinitis alérgica y urticaria.', 200.0, 60, 0, ''],
        ['Ambroxol 30mg', 'Expectorante para tratar la tos con flema y congestión.', 150.0, 80, 0, ''],
        ['Diclofenac 50mg', 'Antiinflamatorio no esteroide para dolores musculares y articulares.', 220.0, 45, 0, ''],
        ['Azitromicina 500mg', 'Antibiótico para infecciones respiratorias y de la piel.', 550.0, 25, 1, ''],
        ['Dexametasona 8mg', 'Corticosteroide antiinflamatorio para alergias severas.', 180.0, 35, 1, ''],
        ['Vitamina C 1000mg', 'Suplemento vitamínico para fortalecer el sistema inmunológico.', 190.0, 90, 0, ''],
        ['Complejo B', 'Suplemento de vitaminas del grupo B para energía y sistema nervioso.', 250.0, 70, 0, '']
    ];

    function crearDatosIniciales() {
        const fecha = nowLocal();

        return {
            version: VERSION,
            usuarios: [
                {
                    id: 1,
                    nombre: 'Administrador',
                    email: 'admin@farmacia.com',
                    password: hashPassword('password'),
                    rol: 'admin',
                    created_at: fecha
                }
            ],
            productos: productosBase.map((producto, indice) => ({
                id: indice + 1,
                nombre: producto[0],
                descripcion: producto[1],
                precio: producto[2],
                stock: producto[3],
                requiere_receta: producto[4],
                imagen: producto[5],
                created_at: fecha
            })),
            carrito: [],
            pedidos: [],
            detalle_pedido: [],
            turnos: [],
            clientes: [],
            nextIds: {
                usuarios: 2,
                productos: productosBase.length + 1,
                carrito: 1,
                pedidos: 1,
                detalle_pedido: 1,
                turnos: 1,
                clientes: 1
            }
        };
    }

    function cargarDatos() {
        let guardado = null;

        try {
            const raw = global.localStorage.getItem(STORAGE_KEY);
            guardado = raw ? JSON.parse(raw) : null;
        } catch {
            guardado = memoria;
        }

        if (
            guardado &&
            guardado.version === VERSION &&
            Array.isArray(guardado.usuarios) &&
            Array.isArray(guardado.productos) &&
            Array.isArray(guardado.carrito) &&
            Array.isArray(guardado.pedidos) &&
            Array.isArray(guardado.detalle_pedido) &&
            Array.isArray(guardado.turnos) &&
            Array.isArray(guardado.clientes) &&
            guardado.nextIds
        ) {
            return guardado;
        }

        const iniciales = crearDatosIniciales();
        memoria = iniciales;
        try {
            global.localStorage.setItem(STORAGE_KEY, JSON.stringify(iniciales));
        } catch {
            // Sin localStorage: se usa la copia en memoria.
        }
        return iniciales;
    }

    let data = cargarDatos();

    function nextId(tabla) {
        const id = Number(data.nextIds[tabla] || 1);
        data.nextIds[tabla] = id + 1;
        return id;
    }

    function usuarioSeguro(usuario) {
        if (!usuario) {
            return null;
        }
        return {
            id: usuario.id,
            nombre: usuario.nombre,
            email: usuario.email,
            rol: usuario.rol,
            created_at: usuario.created_at
        };
    }

    // -----------------------------------------------------------------------
    // Sesión y usuarios
    // -----------------------------------------------------------------------
    function getCurrentUser() {
        const sesion = leerSession();
        if (!sesion || !sesion.usuario_id) {
            return null;
        }

        const usuario = data.usuarios.find((item) => item.id === Number(sesion.usuario_id));
        if (!usuario) {
            guardarSession(null);
            return null;
        }
        return usuarioSeguro(usuario);
    }

    function login(email, password) {
        const correo = String(email || '').trim().toLowerCase();
        const usuario = data.usuarios.find((item) => item.email.toLowerCase() === correo);

        if (!usuario) {
            return { ok: false, error: 'El email no está registrado.' };
        }

        if (!verifyPassword(password, usuario.password)) {
            return { ok: false, error: 'Contraseña incorrecta.' };
        }

        guardarSession({ usuario_id: usuario.id });
        return { ok: true, usuario: usuarioSeguro(usuario) };
    }

    function logout() {
        guardarSession(null);
    }

    function register(nombre, email, password, confirmar) {
        const nombreLimpio = String(nombre || '').trim();
        const correo = String(email || '').trim().toLowerCase();

        if (!nombreLimpio || !correo || !password || !confirmar) {
            return { ok: false, error: 'Todos los campos son obligatorios.' };
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
            return { ok: false, error: 'Email no válido.' };
        }

        if (password !== confirmar) {
            return { ok: false, error: 'Las contraseñas no coinciden.' };
        }

        if (password.length < 6) {
            return { ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
        }

        if (data.usuarios.some((item) => item.email.toLowerCase() === correo)) {
            return { ok: false, error: 'El email ya está registrado.' };
        }

        const usuario = {
            id: nextId('usuarios'),
            nombre: nombreLimpio,
            email: correo,
            password: hashPassword(password),
            rol: 'cliente',
            created_at: nowLocal()
        };

        data.usuarios.push(usuario);
        guardar();
        return { ok: true, usuario: usuarioSeguro(usuario) };
    }

    // -----------------------------------------------------------------------
    // Productos
    // -----------------------------------------------------------------------
    function getProducts({ busqueda = '', receta = '' } = {}) {
        const texto = String(busqueda || '').trim().toLowerCase();

        return data.productos
            .filter((producto) => {
                if (texto) {
                    const coincide = producto.nombre.toLowerCase().includes(texto) ||
                        String(producto.descripcion || '').toLowerCase().includes(texto);
                    if (!coincide) {
                        return false;
                    }
                }

                if (receta === 'si' && !producto.requiere_receta) {
                    return false;
                }
                if (receta === 'no' && producto.requiere_receta) {
                    return false;
                }

                return true;
            })
            .slice()
            .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
            .map((producto) => ({ ...producto }));
    }

    function getFeatured(cantidad) {
        const copia = data.productos.slice();
        for (let i = copia.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [copia[i], copia[j]] = [copia[j], copia[i]];
        }
        return copia.slice(0, cantidad).map((producto) => ({ ...producto }));
    }

    function getProduct(id) {
        const producto = data.productos.find((item) => item.id === Number(id));
        return producto ? { ...producto } : null;
    }

    function getAllProducts() {
        return data.productos.slice().sort((a, b) => b.id - a.id).map((producto) => ({ ...producto }));
    }

    function saveProduct(datos) {
        const nombre = String(datos.nombre || '').trim();
        const descripcion = String(datos.descripcion || '').trim();
        const precio = Number(datos.precio);
        const stock = Number(datos.stock);
        const requiereReceta = datos.requiere_receta ? 1 : 0;

        if (!nombre || !Number.isFinite(precio) || precio < 0 || !Number.isInteger(stock) || stock < 0) {
            return { ok: false, error: 'Datos del producto inválidos.' };
        }

        const id = Number(datos.id) || 0;

        if (id > 0) {
            const producto = data.productos.find((item) => item.id === id);
            if (!producto) {
                return { ok: false, error: 'Producto no encontrado.' };
            }

            producto.nombre = nombre;
            producto.descripcion = descripcion;
            producto.precio = precio;
            producto.stock = stock;
            producto.requiere_receta = requiereReceta;
            guardar();
            return { ok: true, producto: { ...producto } };
        }

        const producto = {
            id: nextId('productos'),
            nombre,
            descripcion,
            precio,
            stock,
            requiere_receta: requiereReceta,
            imagen: '',
            created_at: nowLocal()
        };

        data.productos.push(producto);
        guardar();
        return { ok: true, producto: { ...producto } };
    }

    function deleteProduct(id) {
        const productoId = Number(id);
        data.productos = data.productos.filter((producto) => producto.id !== productoId);
        data.carrito = data.carrito.filter((item) => item.producto_id !== productoId);
        guardar();
        return { ok: true };
    }

    // -----------------------------------------------------------------------
    // Carrito y compras
    // -----------------------------------------------------------------------
    function getCartItems(usuarioId) {
        return data.carrito
            .filter((item) => item.usuario_id === Number(usuarioId))
            .map((item) => {
                const producto = data.productos.find((prod) => prod.id === item.producto_id);
                if (!producto) {
                    return null;
                }
                return {
                    carrito_id: item.id,
                    cantidad: item.cantidad,
                    producto_id: producto.id,
                    nombre: producto.nombre,
                    precio: producto.precio,
                    stock: producto.stock,
                    requiere_receta: producto.requiere_receta
                };
            })
            .filter(Boolean);
    }

    function addToCart(usuarioId, productoId, cantidad) {
        const producto = data.productos.find((item) => item.id === Number(productoId));
        const cantidadNumero = Number(cantidad);
        const uid = Number(usuarioId);

        if (!producto) {
            return { ok: false, error: 'Producto no encontrado.' };
        }

        if (!Number.isInteger(cantidadNumero) || cantidadNumero <= 0) {
            return { ok: false, error: 'Cantidad inválida.' };
        }

        const existente = data.carrito.find((item) => item.usuario_id === uid && item.producto_id === producto.id);
        const nuevaCantidad = (existente ? existente.cantidad : 0) + cantidadNumero;

        if (nuevaCantidad > producto.stock) {
            return { ok: false, error: 'No hay stock suficiente para esa cantidad.' };
        }

        if (existente) {
            existente.cantidad = nuevaCantidad;
        } else {
            data.carrito.push({
                id: nextId('carrito'),
                usuario_id: uid,
                producto_id: producto.id,
                cantidad: cantidadNumero
            });
        }

        guardar();
        return { ok: true };
    }

    function updateCart(usuarioId, carritoId, cantidad) {
        const uid = Number(usuarioId);
        const id = Number(carritoId);
        const item = data.carrito.find((fila) => fila.id === id && fila.usuario_id === uid);

        if (!item) {
            return { ok: false, error: 'El producto no está en el carrito.' };
        }

        let cantidadNumero = Number(cantidad);
        if (!Number.isInteger(cantidadNumero)) {
            cantidadNumero = 1;
        }

        if (cantidadNumero <= 0) {
            data.carrito = data.carrito.filter((fila) => fila.id !== id);
            guardar();
            return { ok: true };
        }

        const producto = data.productos.find((prod) => prod.id === item.producto_id);
        if (!producto || producto.stock <= 0) {
            data.carrito = data.carrito.filter((fila) => fila.id !== id);
            guardar();
            return { ok: true };
        }

        item.cantidad = Math.min(cantidadNumero, producto.stock);
        guardar();
        return { ok: true };
    }

    function removeCartItem(usuarioId, carritoId) {
        data.carrito = data.carrito.filter((item) =>
            !(item.id === Number(carritoId) && item.usuario_id === Number(usuarioId))
        );
        guardar();
        return { ok: true };
    }

    function checkout(usuarioId, aceptoReceta) {
        const uid = Number(usuarioId);
        const usuario = data.usuarios.find((item) => item.id === uid);
        const items = getCartItems(uid);

        if (!usuario) {
            return { ok: false, error: 'Debés iniciar sesión.' };
        }

        if (!items.length) {
            return { ok: false, error: 'carrito_vacio' };
        }

        const productosConReceta = items
            .filter((item) => item.requiere_receta)
            .map((item) => item.nombre);

        if (items.some((item) => item.cantidad > item.stock)) {
            return { ok: false, error: 'stock_insuficiente', productosConReceta };
        }

        if (productosConReceta.length && usuario.rol !== 'admin' && !aceptoReceta) {
            return { ok: false, error: 'receta_requerida', productosConReceta };
        }

        const total = items.reduce((acumulado, item) => acumulado + item.precio * item.cantidad, 0);
        const pedidoId = nextId('pedidos');

        data.pedidos.push({
            id: pedidoId,
            usuario_id: uid,
            total,
            estado: 'pendiente',
            fecha: nowLocal()
        });

        for (const item of items) {
            const producto = data.productos.find((prod) => prod.id === item.producto_id);
            if (!producto) {
                continue;
            }

            data.detalle_pedido.push({
                id: nextId('detalle_pedido'),
                pedido_id: pedidoId,
                producto_id: producto.id,
                nombre: producto.nombre,
                cantidad: item.cantidad,
                precio: item.precio
            });

            producto.stock = Math.max(0, producto.stock - item.cantidad);
        }

        data.carrito = data.carrito.filter((item) => item.usuario_id !== uid);
        guardar();
        return { ok: true, pedido_id: pedidoId, total };
    }

    // -----------------------------------------------------------------------
    // Turnos
    // -----------------------------------------------------------------------
    function getTurnos(usuarioId) {
        return data.turnos
            .filter((turno) => turno.usuario_id === Number(usuarioId))
            .sort((a, b) => `${b.fecha} ${b.hora}`.localeCompare(`${a.fecha} ${a.hora}`))
            .map((turno) => ({ ...turno }));
    }

    function createTurno(usuarioId, fecha, hora, motivo) {
        const fechaLimpia = String(fecha || '').trim();
        const horaLimpia = String(hora || '').trim();
        const motivoLimpio = String(motivo || '').trim();

        if (!fechaLimpia || fechaLimpia <= todayLocal()) {
            return { ok: false, error: 'fecha_pasada' };
        }

        if (!/^\d{2}:\d{2}$/.test(horaLimpia) || horaLimpia < '08:00' || horaLimpia > '18:00') {
            return { ok: false, error: 'hora_invalida' };
        }

        const existe = data.turnos.some((turno) =>
            turno.fecha === fechaLimpia &&
            turno.hora === horaLimpia &&
            turno.estado !== 'cancelado'
        );

        if (existe) {
            return { ok: false, error: 'turno_existe' };
        }

        data.turnos.push({
            id: nextId('turnos'),
            usuario_id: Number(usuarioId),
            fecha: fechaLimpia,
            hora: horaLimpia,
            motivo: motivoLimpio,
            estado: 'pendiente',
            created_at: nowLocal()
        });

        guardar();
        return { ok: true };
    }

    function getAllTurnos() {
        return data.turnos
            .slice()
            .sort((a, b) => `${b.fecha} ${b.hora}`.localeCompare(`${a.fecha} ${a.hora}`))
            .map((turno) => {
                const usuario = data.usuarios.find((item) => item.id === turno.usuario_id);
                return {
                    ...turno,
                    usuario_nombre: usuario ? usuario.nombre : 'Usuario eliminado'
                };
            });
    }

    function updateTurnoStatus(turnoId, estado) {
        const turno = data.turnos.find((item) => item.id === Number(turnoId));
        if (turno) {
            turno.estado = estado;
            guardar();
        }
        return { ok: Boolean(turno) };
    }

    // -----------------------------------------------------------------------
    // Clientes (formulario de compra rápida)
    // -----------------------------------------------------------------------
    const medicamentosConReceta = [
        'antibiotico',
        'clonazepam',
        'ibuprofeno 600',
        'amoxicilina',
        'azitromicina',
        'dexametasona'
    ];

    function createCliente(nombre, dni, medicamento, receta) {
        const nombreLimpio = String(nombre || '').trim();
        const dniLimpio = String(dni || '').trim();
        const medicamentoLimpio = String(medicamento || '').trim();
        const tieneReceta = Number(receta) ? 1 : 0;

        if (!nombreLimpio || !dniLimpio || !medicamentoLimpio) {
            return { ok: false, error: 'campos_obligatorios' };
        }

        if (medicamentosConReceta.includes(medicamentoLimpio.toLowerCase()) && !tieneReceta) {
            return { ok: false, error: 'receta_requerida' };
        }

        data.clientes.push({
            id: nextId('clientes'),
            nombre: nombreLimpio,
            dni: dniLimpio,
            medicamento: medicamentoLimpio,
            receta: tieneReceta,
            created_at: nowLocal()
        });

        guardar();
        return { ok: true };
    }

    // -----------------------------------------------------------------------
    // Administración
    // -----------------------------------------------------------------------
    function getCounts() {
        return {
            productos: data.productos.length,
            pedidos: data.pedidos.length,
            usuarios: data.usuarios.length,
            turnos: data.turnos.filter((turno) => turno.estado === 'pendiente').length
        };
    }

    function getAllPedidos() {
        return data.pedidos
            .slice()
            .sort((a, b) => b.fecha.localeCompare(a.fecha))
            .map((pedido) => {
                const usuario = data.usuarios.find((item) => item.id === pedido.usuario_id);
                return {
                    ...pedido,
                    usuario_nombre: usuario ? usuario.nombre : 'Usuario eliminado'
                };
            });
    }

    function getOrder(pedidoId) {
        const pedido = data.pedidos.find((item) => item.id === Number(pedidoId));
        if (!pedido) {
            return null;
        }

        const usuario = data.usuarios.find((item) => item.id === pedido.usuario_id);
        return {
            ...pedido,
            usuario_nombre: usuario ? usuario.nombre : 'Usuario eliminado',
            email: usuario ? usuario.email : ''
        };
    }

    function getOrderItems(pedidoId) {
        return data.detalle_pedido
            .filter((item) => item.pedido_id === Number(pedidoId))
            .sort((a, b) => a.id - b.id)
            .map((item) => {
                const producto = data.productos.find((prod) => prod.id === item.producto_id);
                return {
                    ...item,
                    producto_nombre: item.nombre || (producto ? producto.nombre : 'Producto eliminado')
                };
            });
    }

    function updateOrderStatus(pedidoId, estado) {
        const pedido = data.pedidos.find((item) => item.id === Number(pedidoId));
        if (pedido) {
            pedido.estado = estado;
            guardar();
        }
        return { ok: Boolean(pedido) };
    }

    function getAllUsuarios() {
        return data.usuarios
            .slice()
            .sort((a, b) => b.id - a.id)
            .map((usuario) => usuarioSeguro(usuario));
    }

    function getAllClientes() {
        return data.clientes.slice().sort((a, b) => b.id - a.id).map((cliente) => ({ ...cliente }));
    }

    // -----------------------------------------------------------------------
    // Exportación
    // -----------------------------------------------------------------------
    global.FarmaciaDB = {
        getCurrentUser,
        login,
        logout,
        register,

        getProducts,
        getFeatured,
        getProduct,
        getAllProducts,
        saveProduct,
        deleteProduct,

        getCartItems,
        addToCart,
        updateCart,
        removeCartItem,
        checkout,

        getTurnos,
        createTurno,
        getAllTurnos,
        updateTurnoStatus,

        createCliente,

        getCounts,
        getAllPedidos,
        getOrder,
        getOrderItems,
        updateOrderStatus,
        getAllUsuarios,
        getAllClientes,

        todayLocal
    };
})(window);
