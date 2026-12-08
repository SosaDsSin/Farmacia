/*
 * Farmacia Spalvieri - aplicación estática (hash routing + localStorage).
 * Funciona en GitHub Pages, Netlify o abriendo index.html directamente.
 */
(function () {
    'use strict';

    const DB = window.FarmaciaDB;
    const app = document.getElementById('app');
    const navMenu = document.getElementById('nav-menu');

    const state = {
        loginError: '',
        registerError: '',
        registerSuccess: '',
        turnoError: '',
        checkoutError: '',
        checkoutRecipeNames: [],
        formResult: null
    };

    let pageStyle = null;

    // -----------------------------------------------------------------------
    // Utilidades de presentación
    // -----------------------------------------------------------------------
    function e(value) {
        return String(value ?? '').replace(/[&<>"']/g, (caracter) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[caracter]));
    }

    const formatoPrecio = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    function money(value) {
        return `$${formatoPrecio.format(Number(value) || 0)}`;
    }

    function formatDate(value, withTime = false) {
        const texto = String(value || '').trim();
        if (!texto) {
            return '';
        }

        const [fecha, hora = ''] = texto.split(' ');
        const partes = fecha.split('-');
        if (partes.length !== 3) {
            return e(texto);
        }

        const [anio, mes, dia] = partes;
        let resultado = `${dia}/${mes}/${anio}`;
        if (withTime && hora) {
            resultado += ` ${hora.slice(0, 5)}`;
        }
        return resultado;
    }

    function estadoBadge(estado) {
        const texto = String(estado || '');
        const capitalizado = texto.charAt(0).toUpperCase() + texto.slice(1);
        return `<span class="estado-badge ${e(texto)}">${e(capitalizado)}</span>`;
    }

    function productImage(producto) {
        if (!producto.imagen) {
            return '';
        }
        return `<img src="imagenes/${encodeURIComponent(producto.imagen)}" alt="${e(producto.nombre)}" class="product-image">`;
    }

    function useStyle(href) {
        if (!pageStyle) {
            pageStyle = document.createElement('link');
            pageStyle.rel = 'stylesheet';
            pageStyle.id = 'page-style';
            document.head.appendChild(pageStyle);
        }

        if (href) {
            pageStyle.href = href;
            pageStyle.disabled = false;
        } else {
            pageStyle.disabled = true;
        }
    }

    function setTitle(titulo) {
        document.title = `${titulo} - Farmacia Spalvieri`;
    }

    function getUser() {
        return DB.getCurrentUser();
    }

    function navigate(path) {
        const destino = `#${path}`;
        if (window.location.hash === destino) {
            renderRoute();
        } else {
            window.location.hash = destino;
        }
    }

    function parseRoute() {
        const raw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : '';
        const [path, query = ''] = raw.split('?');
        return {
            path: path || '/',
            params: new URLSearchParams(query)
        };
    }

    function renderNav() {
        const user = getUser();
        let items = `
            <li><a href="#/">Inicio</a></li>
            <li><a href="#/productos">Productos</a></li>`;

        if (user) {
            items += `
            <li><a href="#/carrito">Carrito</a></li>
            <li><a href="#/turno">Turno</a></li>
            ${user.rol === 'admin' ? '<li><a href="#/admin">Admin</a></li>' : ''}
            <li><a href="#/cuenta">Mi cuenta</a></li>`;
        } else {
            items += `
            <li><a href="#/login">Iniciar Sesión</a></li>
            <li><a href="#/registro">Registrarse</a></li>`;
        }

        navMenu.innerHTML = items;

        const anio = document.getElementById('year');
        if (anio) {
            anio.textContent = new Date().getFullYear();
        }
    }

    // -----------------------------------------------------------------------
    // Inicio
    // -----------------------------------------------------------------------
    function tarjetaInicio(producto) {
        const imagen = productImage(producto);
        return `
                <div class="product-card">
                    <div class="product-img">
                        ${imagen || `<span class="product-icon">${producto.requiere_receta ? '🔴' : '🟢'}</span>`}
                    </div>
                    <div class="product-info">
                        <h3>${e(producto.nombre)}</h3>
                        <p class="product-price">${money(producto.precio)}</p>
                        <p class="product-stock ${producto.stock > 0 ? 'in-stock' : 'out-stock'}">
                            ${producto.stock > 0 ? 'En stock' : 'Agotado'}
                        </p>
                        <a href="#/productos" class="btn btn-small">Ver más</a>
                    </div>
                </div>`;
    }

    function renderHome() {
        useStyle(null);
        setTitle('Inicio');

        const destacados = DB.getFeatured(4);

        app.innerHTML = `
<section class="hero">
    <div class="hero-content">
        <h1>Tu Salud, Nuestra Prioridad</h1>
        <p>Medicamentos, cuidado personal y asesoramiento farmacéutico profesional.</p>
        <div class="hero-buttons">
            <a href="#/productos" class="btn btn-primary">Ver Productos</a>
            <a href="#/turno" class="btn btn-secondary">Sacar Turno</a>
        </div>
    </div>
</section>

<section class="section">
    <div class="container">
        <h2 class="section-title">Productos Destacados</h2>
        <div class="product-grid">${destacados.map(tarjetaInicio).join('')}
        </div>
    </div>
</section>

<section class="section bg-light">
    <div class="container">
        <h2 class="section-title">Nuestros Servicios</h2>
        <div class="services-grid">
            <div class="service-card">
                <div class="service-icon">💊</div>
                <h3>Venta de Medicamentos</h3>
                <p>Medicamentos con y sin receta, siempre originales y de calidad.</p>
            </div>
            <div class="service-card">
                <div class="service-icon">📋</div>
                <h3>Turnos Online</h3>
                <p>Solicitá tu turno para atención farmacéutica personalizada.</p>
            </div>
            <div class="service-card">
                <div class="service-icon">🚚</div>
                <h3>Envío a Domicilio</h3>
                <p>Recibí tus productos cómodamente en tu hogar.</p>
            </div>
            <div class="service-card">
                <div class="service-icon">💬</div>
                <h3>Asesoramiento</h3>
                <p>Consultá con nuestros farmacéuticos profesionales.</p>
            </div>
        </div>
    </div>
</section>`;
    }

    // -----------------------------------------------------------------------
    // Catálogo
    // -----------------------------------------------------------------------
    function tarjetaCatalogo(producto, user) {
        const imagen = productImage(producto);
        let accion;

        if (!user) {
            accion = '<a href="#/login" class="btn btn-small">Inicia sesión para comprar</a>';
        } else if (producto.stock > 0) {
            accion = `
                            <form data-form="add-cart" class="add-cart-form">
                                <input type="hidden" name="producto_id" value="${producto.id}">
                                <input type="number" name="cantidad" value="1" min="1" max="${producto.stock}" class="qty-input">
                                <button type="submit" class="btn btn-primary btn-small">Agregar al Carrito</button>
                            </form>`;
        } else {
            accion = '<button class="btn btn-disabled" disabled>Agotado</button>';
        }

        return `
                    <div class="product-card">
                        <div class="product-img">
                            ${imagen || `<div class="product-placeholder">${e(String(producto.nombre || '').charAt(0))}</div>`}
                            ${producto.requiere_receta ? '<span class="receta-badge">Requiere Receta</span>' : ''}
                        </div>
                        <div class="product-info">
                            <h3>${e(producto.nombre)}</h3>
                            <p class="product-desc">${e(producto.descripcion)}</p>
                            <p class="product-price">${money(producto.precio)}</p>
                            <p class="product-stock ${producto.stock > 0 ? 'in-stock' : 'out-stock'}">
                                ${producto.stock > 0 ? `Stock: ${producto.stock} unidades` : 'Agotado'}
                            </p>
                            ${accion}
                        </div>
                    </div>`;
    }

    function renderProducts(params) {
        useStyle('productos.css');
        setTitle('Productos');

        const user = getUser();
        const busqueda = String(params.get('busqueda') || '').trim();
        const recetaFilter = String(params.get('receta') || '');
        const productos = DB.getProducts({ busqueda, receta: recetaFilter });

        const grilla = productos.length
            ? `<div class="product-grid">${productos.map((producto) => tarjetaCatalogo(producto, user)).join('')}
            </div>`
            : '<p class="no-results">No se encontraron productos.</p>';

        app.innerHTML = `
<section class="section">
    <div class="container">
        <h2 class="section-title">Catálogo de Productos</h2>

        <form data-form="product-filter" class="search-filter">
            <div class="search-box">
                <input type="text" name="busqueda" placeholder="Buscar medicamentos..." value="${e(busqueda)}">
                <button type="submit" class="btn btn-primary">Buscar</button>
            </div>
            <div class="filter-box">
                <label>Filtrar por receta:</label>
                <select name="receta" data-change="submit-form">
                    <option value="">Todos</option>
                    <option value="si" ${recetaFilter === 'si' ? 'selected' : ''}>Con receta</option>
                    <option value="no" ${recetaFilter === 'no' ? 'selected' : ''}>Sin receta</option>
                </select>
            </div>
        </form>

        ${grilla}
    </div>
</section>`;
    }

    // -----------------------------------------------------------------------
    // Login / Registro
    // -----------------------------------------------------------------------
    function renderLogin() {
        useStyle(null);
        setTitle('Iniciar Sesión');

        const error = state.loginError;
        state.loginError = '';

        app.innerHTML = `
<div class="auth-container">
    <div class="auth-card">
        <h2>Iniciar Sesión</h2>
        ${error ? `<div class="alert alert-error">${e(error)}</div>` : ''}
        <form data-form="login">
            <div class="form-group">
                <label>Email</label>
                <input type="email" name="email" required>
            </div>
            <div class="form-group">
                <label>Contraseña</label>
                <input type="password" name="password" required>
            </div>
            <button type="submit" class="btn btn-primary btn-full">Ingresar</button>
        </form>
        <p class="auth-link">¿No tienes cuenta? <a href="#/registro">Regístrate</a></p>
    </div>
</div>`;
    }

    function renderRegister() {
        useStyle(null);
        setTitle('Registrarse');

        const error = state.registerError;
        const exito = state.registerSuccess;
        state.registerError = '';
        state.registerSuccess = '';

        app.innerHTML = `
<div class="auth-container">
    <div class="auth-card">
        <h2>Crear Cuenta</h2>
        ${error ? `<div class="alert alert-error">${e(error)}</div>` : ''}
        ${exito ? `<div class="alert alert-success">${e(exito)}</div>` : ''}
        <form data-form="register">
            <div class="form-group">
                <label>Nombre Completo</label>
                <input type="text" name="nombre" required>
            </div>
            <div class="form-group">
                <label>Email</label>
                <input type="email" name="email" required>
            </div>
            <div class="form-group">
                <label>Contraseña</label>
                <input type="password" name="password" required>
            </div>
            <div class="form-group">
                <label>Confirmar Contraseña</label>
                <input type="password" name="confirmar_password" required>
            </div>
            <button type="submit" class="btn btn-primary btn-full">Registrarse</button>
        </form>
        <p class="auth-link">¿Ya tienes cuenta? <a href="#/login">Inicia Sesión</a></p>
    </div>
</div>`;
    }

    // -----------------------------------------------------------------------
    // Carrito
    // -----------------------------------------------------------------------
    function renderCart(params) {
        useStyle(null);
        setTitle('Carrito');

        const user = getUser();
        if (!user) {
            navigate('/login');
            return;
        }

        const items = DB.getCartItems(user.id);
        const mensaje = String(params.get('msg') || '');

        const mensajes = {
            compra_exitosa: '<div class="alert alert-success">¡Compra realizada con éxito!</div>',
            stock_insuficiente: '<div class="alert alert-error">Stock insuficiente para algunos productos.</div>',
            receta_requerida: '<div class="alert alert-error">Algunos productos requieren receta médica.</div>'
        };

        let contenido;

        if (!items.length) {
            contenido = `
            <div class="empty-cart">
                <p>Tu carrito está vacío.</p>
                <a href="#/productos" class="btn btn-primary">Ver Productos</a>
            </div>`;
        } else {
            let total = 0;
            const filas = items.map((item) => {
                const subtotal = Number(item.precio) * Number(item.cantidad);
                total += subtotal;
                return `
                            <tr>
                                <td>${e(item.nombre)}</td>
                                <td>${money(item.precio)}</td>
                                <td>
                                    <form data-form="cart-update" class="qty-form">
                                        <input type="hidden" name="carrito_id" value="${item.carrito_id}">
                                        <input type="number" name="cantidad" value="${item.cantidad}" min="1" max="${item.stock}" class="qty-input" data-change="submit-form">
                                    </form>
                                </td>
                                <td>${money(subtotal)}</td>
                                <td>
                                    <button type="button" class="btn btn-danger btn-small" data-action="cart-remove" data-id="${item.carrito_id}">Eliminar</button>
                                </td>
                            </tr>`;
            }).join('');

            contenido = `
            <div class="cart-table-wrapper">
                <table class="cart-table">
                    <thead>
                        <tr>
                            <th>Producto</th>
                            <th>Precio Unit.</th>
                            <th>Cantidad</th>
                            <th>Subtotal</th>
                            <th>Acción</th>
                        </tr>
                    </thead>
                    <tbody>${filas}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colspan="3" class="text-right"><strong>Total:</strong></td>
                            <td><strong>${money(total)}</strong></td>
                            <td></td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            <div class="cart-actions">
                <a href="#/productos" class="btn btn-secondary">Seguir Comprando</a>
                <a href="#/comprar" class="btn btn-primary">Finalizar Compra</a>
            </div>`;
        }

        app.innerHTML = `
<section class="section">
    <div class="container">
        <div class="section-title-with-icon">
            <img src="imagenes/carrito-de-compras.png" alt="Carrito de compras" class="section-icon">
            <h2 class="section-title">Tu Carrito</h2>
        </div>

        ${mensajes[mensaje] || ''}

        ${contenido}
    </div>
</section>`;
    }

    // -----------------------------------------------------------------------
    // Finalizar compra
    // -----------------------------------------------------------------------
    function renderCheckout() {
        useStyle(null);
        setTitle('Finalizar Compra');

        const user = getUser();
        if (!user) {
            navigate('/login');
            return;
        }

        const items = DB.getCartItems(user.id);
        if (!items.length) {
            navigate('/carrito');
            return;
        }

        const error = state.checkoutError;
        const productosConReceta = state.checkoutRecipeNames;
        state.checkoutError = '';
        state.checkoutRecipeNames = [];

        let alerta = '';

        if (error === 'receta_requerida') {
            alerta = `
            <div class="alert alert-error">
                Los siguientes productos requieren receta médica: ${e(productosConReceta.join(', '))}.
                Debes confirmar que poseés la receta para continuar.
            </div>`;
        } else if (error === 'stock_insuficiente') {
            alerta = '<div class="alert alert-error">Stock insuficiente. Revisá tu carrito.</div>';
        } else if (error) {
            alerta = `<div class="alert alert-error">${e(error)}</div>`;
        }

        const pendientesReceta = items.filter((item) => item.requiere_receta).map((item) => item.nombre);

        let total = 0;
        const filas = items.map((item) => {
            const subtotal = Number(item.precio) * Number(item.cantidad);
            total += subtotal;
            return `
                        <tr>
                            <td>${e(item.nombre)}</td>
                            <td>${item.cantidad}</td>
                            <td>${money(item.precio)}</td>
                            <td>${money(subtotal)}</td>
                        </tr>`;
        }).join('');

        app.innerHTML = `
<section class="section">
    <div class="container">
        <h2 class="section-title">Finalizar Compra</h2>

        ${alerta}

        <div class="checkout-resumen">
            <h3>Resumen del Pedido</h3>
            <table class="cart-table">
                <thead>
                    <tr><th>Producto</th><th>Cant.</th><th>Precio</th><th>Subtotal</th></tr>
                </thead>
                <tbody>${filas}
                </tbody>
                <tfoot>
                    <tr><td colspan="3" class="text-right"><strong>Total:</strong></td><td><strong>${money(total)}</strong></td></tr>
                </tfoot>
            </table>
        </div>

        <form data-form="checkout" class="checkout-form">
            ${pendientesReceta.length ? `
                <div class="form-group check-group">
                    <label>
                        <input type="checkbox" name="acepto_receta" value="1" required>
                        Confirmo que poseo receta médica para los productos que lo requieren.
                    </label>
                </div>` : ''}
            <div class="cart-actions">
                <a href="#/carrito" class="btn btn-secondary">Volver al Carrito</a>
                <button type="submit" class="btn btn-primary">Confirmar y Pagar</button>
            </div>
        </form>
    </div>
</section>`;
    }

    // -----------------------------------------------------------------------
    // Cuenta
    // -----------------------------------------------------------------------
    function renderAccount() {
        useStyle(null);
        setTitle('Mi cuenta');

        const user = getUser();
        if (!user) {
            navigate('/login');
            return;
        }

        const inicial = String(user.nombre || '').charAt(0).toUpperCase();

        app.innerHTML = `
<div class="account-page">
    <div class="account-card">
        <div class="account-header">
            <div class="account-avatar">
                ${e(inicial)}
            </div>
            <div>
                <p class="account-eyebrow">Cuenta</p>
                <h2>${e(user.nombre)}</h2>
                <p class="account-subtitle">Gestiona los datos de tu cuenta en la farmacia.</p>
            </div>
        </div>

        <div class="account-section">
            <h3>Información personal</h3>
            <div class="account-details">
                <div class="account-row">
                    <div>
                        <span class="account-label">Nombre</span>
                        <strong>${e(user.nombre)}</strong>
                    </div>
                </div>
                <div class="account-row">
                    <div>
                        <span class="account-label">Email</span>
                        <strong>${e(user.email)}</strong>
                    </div>
                </div>
                <div class="account-row">
                    <div>
                        <span class="account-label">Rol</span>
                        <strong>${e(user.rol)}</strong>
                    </div>
                </div>
            </div>
        </div>

        <div class="account-actions">
            <a href="#/logout" class="btn btn-danger">Cerrar sesión</a>
        </div>
    </div>
</div>`;
    }

    // -----------------------------------------------------------------------
    // Turnos
    // -----------------------------------------------------------------------
    function renderTurno(params) {
        useStyle('admin.css');
        setTitle('Sacar Turno');

        const user = getUser();
        if (!user) {
            navigate('/login');
            return;
        }

        const turnos = DB.getTurnos(user.id);
        const mensaje = String(params.get('msg') || '');
        const error = state.turnoError || String(params.get('error') || '');
        state.turnoError = '';

        const mensajes = {
            exitoso: '<div class="alert alert-success">Turno solicitado con éxito. Te confirmaremos pronto.</div>',
            fecha_pasada: '<div class="alert alert-error">La fecha debe ser posterior a hoy.</div>',
            hora_invalida: '<div class="alert alert-error">La hora debe ser entre 08:00 y 18:00.</div>',
            turno_existe: '<div class="alert alert-error">Ya tenés un turno en esa fecha y hora.</div>'
        };

        const cabecera = error ? mensajes[error] || '' : mensajes[mensaje] || '';

        const tabla = turnos.length
            ? `
            <h3 style="margin-top: 40px;">Mis Turnos</h3>
            <div class="table-wrapper">
                <table class="admin-table">
                    <thead>
                        <tr><th>Fecha</th><th>Hora</th><th>Motivo</th><th>Estado</th></tr>
                    </thead>
                    <tbody>${turnos.map((turno) => `
                            <tr>
                                <td>${formatDate(turno.fecha)}</td>
                                <td>${e(turno.hora)}</td>
                                <td>${e(turno.motivo)}</td>
                                <td>${estadoBadge(turno.estado)}</td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>`
            : '';

        app.innerHTML = `
<section class="section">
    <div class="container">
        <h2 class="section-title">Solicitar Turno</h2>

        ${cabecera}

        <form data-form="turno" class="turno-form">
            <div class="form-group">
                <label>Fecha</label>
                <input type="date" name="fecha" required min="${DB.todayLocal()}">
            </div>
            <div class="form-group">
                <label>Hora</label>
                <input type="time" name="hora" required min="08:00" max="18:00">
            </div>
            <div class="form-group">
                <label>Motivo de la consulta</label>
                <textarea name="motivo" rows="3" placeholder="Describí brevemente el motivo de tu visita..." required></textarea>
            </div>
            <button type="submit" class="btn btn-primary">Solicitar Turno</button>
        </form>

        ${tabla}
    </div>
</section>`;
    }

    // -----------------------------------------------------------------------
    // Información
    // -----------------------------------------------------------------------
    function renderInfo() {
        useStyle(null);
        setTitle('Más información');

        app.innerHTML = `
<section class="section">
    <div class="container">
        <div class="info-page">
            <div class="info-card">
                <h1 class="section-title">Más información sobre la farmacia</h1>
                <p class="info-intro">Encontrá nuestra ubicación, los horarios de atención y los enlaces para llegar fácilmente.</p>

                <div class="info-grid">
                    <div class="info-block">
                        <h3>📍 Dirección</h3>
                        <p><strong>Farmacia Spalvieri</strong></p>
                        <p>C. 39 5406, B1861 Platanos</p>
                        <p>La Plata, Buenos Aires, Argentina</p>
                        <div class="info-actions">
                            <a href="https://www.google.com/maps/search/?api=1&query=C.%2039%205406,%20B1861%20Platanos" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Abrir en Google Maps</a>
                            <a href="https://www.waze.com/ul?q=C.%2039%205406,%20B1861%20Platanos&navigate=yes" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Abrir en Waze</a>
                        </div>
                    </div>

                    <div class="info-block">
                        <h3>🕒 Horarios de atención</h3>
                        <ul class="info-list">
                            <li><strong>Lunes:</strong> 08:30 - 13:00 | 16:30 - 20:30</li>
                            <li><strong>Martes:</strong> 08:30 - 13:00 | 16:30 - 20:30</li>
                            <li><strong>Miércoles:</strong> 08:30 - 13:00 | 16:30 - 20:30</li>
                            <li><strong>Jueves:</strong> 08:30 - 13:00 | 16:30 - 20:30</li>
                            <li><strong>Viernes:</strong> 08:30 - 13:00 | 16:30 - 20:30</li>
                            <li><strong>Sábado:</strong> 08:30 - 13:00 | 16:30 - 20:30</li>
                        </ul>
                    </div>
                </div>

                <div class="map-card">
                    <h3>🗺️ Cómo llegar</h3>
                    <iframe class="map-frame" src="https://www.google.com/maps?q=C.%2039%205406,%20B1861%20Platanos&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
                </div>
            </div>
        </div>
    </div>
</section>`;
    }

    // -----------------------------------------------------------------------
    // Formulario de compra rápida
    // -----------------------------------------------------------------------
    function renderFormulario() {
        useStyle(null);
        setTitle('Datos del Cliente');

        app.innerHTML = `
<section class="section">
    <div class="container">
        <h2 class="section-title">Formulario de Compra Rápida</h2>
        <form data-form="quick-buy" class="turno-form">
            <div class="form-group">
                <label>Nombre:</label>
                <input type="text" name="nombre" required>
            </div>
            <div class="form-group">
                <label>DNI:</label>
                <input type="text" name="dni" required>
            </div>
            <div class="form-group">
                <label>Medicamento:</label>
                <input type="text" name="medicamento" required>
            </div>
            <div class="form-group">
                <label>¿Tiene receta?</label>
                <select name="receta">
                    <option value="1">Sí</option>
                    <option value="0">No</option>
                </select>
            </div>
            <button type="submit" class="btn btn-primary">Enviar</button>
        </form>
    </div>
</section>`;
    }

    function renderResultado() {
        useStyle(null);
        setTitle('Resultado');

        const resultado = state.formResult;
        let contenido;

        if (!resultado) {
            contenido = `
            <div class="alert alert-error">
                <h2>Sin resultados</h2>
                <p>No hay ninguna compra para mostrar.</p>
                <a href="#/formulario" class="btn btn-secondary">Ir al formulario</a>
            </div>`;
        } else if (resultado.ok) {
            contenido = `
            <div class="alert alert-success">
                <h2>Compra realizada con éxito</h2>
                <p>Gracias ${e(resultado.nombre)}, tu solicitud ha sido registrada.</p>
                <a href="#/" class="btn btn-primary">Volver al inicio</a>
            </div>`;
        } else if (resultado.message) {
            contenido = `
            <div class="alert alert-error">
                <h2>Error</h2>
                <p>${e(resultado.message)}</p>
                <a href="#/formulario" class="btn btn-secondary">Volver</a>
            </div>`;
        } else {
            contenido = `
            <div class="alert alert-error">
                <h2>Este medicamento requiere receta médica</h2>
                <p>Debe presentar receta médica para comprar ${e(resultado.medicamento)}.</p>
                <a href="#/formulario" class="btn btn-secondary">Volver</a>
            </div>`;
        }

        app.innerHTML = `
<section class="section">
    <div class="container">
        ${contenido}
    </div>
</section>`;
    }

    // -----------------------------------------------------------------------
    // Administración
    // -----------------------------------------------------------------------
    function renderAdmin(params) {
        useStyle('admin.css');
        setTitle('Panel de Administración');

        const user = getUser();
        if (!user || user.rol !== 'admin') {
            navigate('/');
            return;
        }

        const seccion = String(params.get('seccion') || 'dashboard');
        const counts = DB.getCounts();
        const productos = DB.getAllProducts();
        const pedidos = DB.getAllPedidos();
        const turnos = DB.getAllTurnos();
        const usuarios = DB.getAllUsuarios();
        const clientes = DB.getAllClientes();
        const msg = params.has('msg');

        const nav = [
            ['dashboard', 'Dashboard'],
            ['productos', 'Productos'],
            ['pedidos', 'Pedidos'],
            ['turnos', 'Turnos'],
            ['usuarios', 'Usuarios'],
            ['clientes', 'Clientes']
        ].map(([clave, texto]) => `<a href="#/admin?seccion=${clave}" class="admin-nav-link ${seccion === clave ? 'active' : ''}">${texto}</a>`).join('\n            ');

        let contenido = '';

        if (seccion === 'dashboard') {
            contenido = `
            <div class="dashboard-grid">
                <div class="dashboard-card">
                    <h3>${counts.productos}</h3>
                    <p>Productos</p>
                    <a href="#/admin?seccion=productos">Gestionar</a>
                </div>
                <div class="dashboard-card">
                    <h3>${counts.pedidos}</h3>
                    <p>Pedidos</p>
                    <a href="#/admin?seccion=pedidos">Ver</a>
                </div>
                <div class="dashboard-card">
                    <h3>${counts.usuarios}</h3>
                    <p>Usuarios</p>
                    <a href="#/admin?seccion=usuarios">Ver</a>
                </div>
                <div class="dashboard-card">
                    <h3>${counts.turnos}</h3>
                    <p>Turnos Pendientes</p>
                    <a href="#/admin?seccion=turnos">Gestionar</a>
                </div>
            </div>`;
        } else if (seccion === 'productos') {
            contenido = `
            <div class="section-header">
                <h3>Gestión de Productos</h3>
                <a href="#/admin/producto" class="btn btn-primary">+ Nuevo Producto</a>
            </div>
            <div class="table-wrapper">
                <table class="admin-table">
                    <thead>
                        <tr><th>ID</th><th>Nombre</th><th>Precio</th><th>Stock</th><th>Receta</th><th>Acciones</th></tr>
                    </thead>
                    <tbody>${productos.map((producto) => `
                            <tr>
                                <td>${producto.id}</td>
                                <td>${e(producto.nombre)}</td>
                                <td>${money(producto.precio)}</td>
                                <td>${producto.stock}</td>
                                <td>${producto.requiere_receta ? 'Sí' : 'No'}</td>
                                <td>
                                    <a href="#/admin/producto?id=${producto.id}" class="btn btn-small">Editar</a>
                                    <button type="button" class="btn btn-danger btn-small" data-action="admin-delete-product" data-id="${producto.id}">Eliminar</button>
                                </td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>`;
        } else if (seccion === 'pedidos') {
            contenido = `
            <h3>Gestión de Pedidos</h3>
            <div class="table-wrapper">
                <table class="admin-table">
                    <thead>
                        <tr><th>ID</th><th>Usuario</th><th>Total</th><th>Estado</th><th>Fecha</th><th>Acción</th></tr>
                    </thead>
                    <tbody>${pedidos.map((pedido) => `
                            <tr>
                                <td>#${pedido.id}</td>
                                <td>${e(pedido.usuario_nombre)}</td>
                                <td>${money(pedido.total)}</td>
                                <td>${estadoBadge(pedido.estado)}</td>
                                <td>${formatDate(pedido.fecha, true)}</td>
                                <td>
                                    <a href="#/admin/pedido?id=${pedido.id}" class="btn btn-small">Ver</a>
                                    <select data-change="order-status" data-id="${pedido.id}">
                                        <option value="">Cambiar</option>
                                        <option value="pendiente">Pendiente</option>
                                        <option value="confirmado">Confirmado</option>
                                        <option value="enviado">Enviado</option>
                                        <option value="entregado">Entregado</option>
                                        <option value="cancelado">Cancelado</option>
                                    </select>
                                </td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>`;
        } else if (seccion === 'turnos') {
            contenido = `
            <h3>Gestión de Turnos</h3>
            <div class="table-wrapper">
                <table class="admin-table">
                    <thead>
                        <tr><th>ID</th><th>Usuario</th><th>Fecha</th><th>Hora</th><th>Motivo</th><th>Estado</th><th>Acción</th></tr>
                    </thead>
                    <tbody>${turnos.map((turno) => `
                            <tr>
                                <td>${turno.id}</td>
                                <td>${e(turno.usuario_nombre)}</td>
                                <td>${formatDate(turno.fecha)}</td>
                                <td>${e(turno.hora)}</td>
                                <td>${e(turno.motivo)}</td>
                                <td>${estadoBadge(turno.estado)}</td>
                                <td>
                                    <select data-change="turno-status" data-id="${turno.id}">
                                        <option value="">Cambiar</option>
                                        <option value="pendiente">Pendiente</option>
                                        <option value="confirmado">Confirmar</option>
                                        <option value="cancelado">Cancelar</option>
                                    </select>
                                </td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>`;
        } else if (seccion === 'usuarios') {
            contenido = `
            <h3>Usuarios Registrados</h3>
            <div class="table-wrapper">
                <table class="admin-table">
                    <thead>
                        <tr><th>ID</th><th>Nombre</th><th>Email</th><th>Rol</th><th>Registro</th></tr>
                    </thead>
                    <tbody>${usuarios.map((usuario) => `
                            <tr>
                                <td>${usuario.id}</td>
                                <td>${e(usuario.nombre)}</td>
                                <td>${e(usuario.email)}</td>
                                <td>${e(String(usuario.rol || '').charAt(0).toUpperCase() + String(usuario.rol || '').slice(1))}</td>
                                <td>${formatDate(usuario.created_at)}</td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>`;
        } else if (seccion === 'clientes') {
            contenido = `
            <h3>Clientes (Formulario antiguo)</h3>
            <div class="table-wrapper">
                <table class="admin-table">
                    <thead>
                        <tr><th>ID</th><th>Nombre</th><th>DNI</th><th>Medicamento</th><th>Receta</th><th>Fecha</th></tr>
                    </thead>
                    <tbody>${clientes.map((cliente) => `
                            <tr>
                                <td>${cliente.id}</td>
                                <td>${e(cliente.nombre)}</td>
                                <td>${e(cliente.dni)}</td>
                                <td>${e(cliente.medicamento)}</td>
                                <td>${cliente.receta ? 'Sí' : 'No'}</td>
                                <td>${formatDate(cliente.created_at)}</td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>`;
        }

        app.innerHTML = `
<section class="section">
    <div class="container">
        <h2 class="section-title">Panel de Administración</h2>

        <div class="admin-nav">
            ${nav}
        </div>

        ${msg ? '<div class="alert alert-success">Operación realizada con éxito.</div>' : ''}

        ${contenido}
    </div>
</section>`;
    }

    function renderAdminProductForm(params) {
        useStyle('admin.css');
        setTitle('Producto');

        const user = getUser();
        if (!user || user.rol !== 'admin') {
            navigate('/');
            return;
        }

        const id = Number(params.get('id')) || 0;
        const producto = id > 0 ? DB.getProduct(id) : null;
        const editar = Boolean(producto);
        const datos = producto || {
            nombre: '',
            descripcion: '',
            precio: '',
            stock: '',
            requiere_receta: 0
        };

        app.innerHTML = `
<section class="section">
    <div class="container">
        <h2 class="section-title">${editar ? 'Editar Producto' : 'Nuevo Producto'}</h2>
        <form data-form="product-save" data-id="${editar ? producto.id : ''}" class="producto-form">
            <div class="form-group">
                <label>Nombre</label>
                <input type="text" name="nombre" value="${e(datos.nombre)}" required>
            </div>
            <div class="form-group">
                <label>Descripción</label>
                <textarea name="descripcion" rows="3">${e(datos.descripcion)}</textarea>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Precio ($)</label>
                    <input type="number" step="0.01" name="precio" value="${e(datos.precio)}" required>
                </div>
                <div class="form-group">
                    <label>Stock</label>
                    <input type="number" name="stock" value="${e(datos.stock)}" required>
                </div>
            </div>
            <div class="form-group check-group">
                <label>
                    <input type="checkbox" name="requiere_receta" value="1" ${datos.requiere_receta ? 'checked' : ''}>
                    Requiere receta médica
                </label>
            </div>
            <div class="form-actions">
                <a href="#/admin?seccion=productos" class="btn btn-secondary">Cancelar</a>
                <button type="submit" class="btn btn-primary">${editar ? 'Guardar Cambios' : 'Crear Producto'}</button>
            </div>
        </form>
    </div>
</section>`;
    }

    function renderAdminOrder(params) {
        useStyle('admin.css');
        setTitle('Pedido');

        const user = getUser();
        if (!user || user.rol !== 'admin') {
            navigate('/');
            return;
        }

        const id = Number(params.get('id')) || 0;
        const pedido = DB.getOrder(id);
        if (!pedido) {
            navigate('/admin?seccion=pedidos');
            return;
        }

        const items = DB.getOrderItems(id);

        app.innerHTML = `
<section class="section">
    <div class="container">
        <h2 class="section-title">Pedido #${pedido.id}</h2>
        <div class="pedido-info">
            <p><strong>Usuario:</strong> ${e(pedido.usuario_nombre)} (${e(pedido.email)})</p>
            <p><strong>Fecha:</strong> ${formatDate(pedido.fecha, true)}</p>
            <p><strong>Total:</strong> ${money(pedido.total)}</p>
            <p><strong>Estado:</strong> ${estadoBadge(pedido.estado)}</p>
        </div>
        <table class="admin-table">
            <thead>
                <tr><th>Producto</th><th>Cantidad</th><th>Precio Unit.</th><th>Subtotal</th></tr>
            </thead>
            <tbody>${items.map((item) => `
                    <tr>
                        <td>${e(item.producto_nombre)}</td>
                        <td>${item.cantidad}</td>
                        <td>${money(item.precio)}</td>
                        <td>${money(item.cantidad * item.precio)}</td>
                    </tr>`).join('')}
            </tbody>
        </table>
        <a href="#/admin?seccion=pedidos" class="btn btn-secondary">Volver</a>
    </div>
</section>`;
    }

    function renderNotFound() {
        useStyle(null);
        setTitle('Página no encontrada');

        app.innerHTML = `
<section class="section">
    <div class="container">
        <div class="alert alert-error">
            <h2>Página no encontrada</h2>
            <p>La página que buscás no existe.</p>
            <a href="#/" class="btn btn-primary">Volver al inicio</a>
        </div>
    </div>
</section>`;
    }

    // -----------------------------------------------------------------------
    // Router
    // -----------------------------------------------------------------------
    function renderRoute() {
        renderNav();

        const { path, params } = parseRoute();

        switch (path) {
            case '/':
                renderHome();
                break;
            case '/productos':
                renderProducts(params);
                break;
            case '/login':
                renderLogin();
                break;
            case '/registro':
                renderRegister();
                break;
            case '/carrito':
                renderCart(params);
                break;
            case '/comprar':
                renderCheckout();
                break;
            case '/cuenta':
                renderAccount();
                break;
            case '/turno':
                renderTurno(params);
                break;
            case '/informacion':
                renderInfo();
                break;
            case '/formulario':
                renderFormulario();
                break;
            case '/resultado':
                renderResultado();
                break;
            case '/admin':
                renderAdmin(params);
                break;
            case '/admin/producto':
                renderAdminProductForm(params);
                break;
            case '/admin/pedido':
                renderAdminOrder(params);
                break;
            case '/logout':
                DB.logout();
                navigate('/login');
                break;
            default:
                renderNotFound();
        }
    }

    // -----------------------------------------------------------------------
    // Eventos
    // -----------------------------------------------------------------------
    async function manejarFormulario(action, form) {
        const user = getUser();

        if (action === 'product-filter') {
            const busqueda = String(form.querySelector('[name="busqueda"]').value || '').trim();
            const receta = String(form.querySelector('[name="receta"]').value || '');
            const params = new URLSearchParams();
            if (busqueda) {
                params.set('busqueda', busqueda);
            }
            if (receta) {
                params.set('receta', receta);
            }
            const query = params.toString();
            navigate(`/productos${query ? `?${query}` : ''}`);
            return;
        }

        if (action === 'add-cart') {
            if (!user) {
                navigate('/login');
                return;
            }

            const productoId = Number(form.querySelector('[name="producto_id"]').value);
            const cantidad = Number(form.querySelector('[name="cantidad"]').value);
            const resultado = DB.addToCart(user.id, productoId, cantidad);

            if (!resultado.ok) {
                window.alert(resultado.error || 'No se pudo agregar el producto.');
                return;
            }

            navigate('/carrito');
            return;
        }

        if (action === 'login') {
            const email = form.querySelector('[name="email"]').value;
            const password = form.querySelector('[name="password"]').value;
            const resultado = DB.login(email, password);

            if (!resultado.ok) {
                state.loginError = resultado.error;
                renderRoute();
                return;
            }

            navigate('/');
            return;
        }

        if (action === 'register') {
            const nombre = form.querySelector('[name="nombre"]').value;
            const email = form.querySelector('[name="email"]').value;
            const password = form.querySelector('[name="password"]').value;
            const confirmar = form.querySelector('[name="confirmar_password"]').value;
            const resultado = DB.register(nombre, email, password, confirmar);

            if (!resultado.ok) {
                state.registerError = resultado.error;
                renderRoute();
                return;
            }

            state.registerSuccess = 'Registro exitoso. Ya puedes iniciar sesión.';
            renderRoute();
            return;
        }

        if (action === 'cart-update') {
            if (!user) {
                navigate('/login');
                return;
            }

            const carritoId = Number(form.querySelector('[name="carrito_id"]').value);
            const cantidad = Number(form.querySelector('[name="cantidad"]').value);
            DB.updateCart(user.id, carritoId, cantidad);
            navigate('/carrito');
            return;
        }

        if (action === 'checkout') {
            if (!user) {
                navigate('/login');
                return;
            }

            const checkbox = form.querySelector('[name="acepto_receta"]');
            const resultado = DB.checkout(user.id, Boolean(checkbox && checkbox.checked));

            if (!resultado.ok) {
                if (resultado.error === 'carrito_vacio') {
                    navigate('/carrito');
                    return;
                }

                state.checkoutError = resultado.error === 'stock_insuficiente'
                    ? 'stock_insuficiente'
                    : resultado.error === 'receta_requerida'
                        ? 'receta_requerida'
                        : 'Error al procesar la compra. Intente de nuevo.';
                state.checkoutRecipeNames = resultado.productosConReceta || [];
                renderRoute();
                return;
            }

            navigate('/carrito?msg=compra_exitosa');
            return;
        }

        if (action === 'turno') {
            if (!user) {
                navigate('/login');
                return;
            }

            const fecha = form.querySelector('[name="fecha"]').value;
            const hora = form.querySelector('[name="hora"]').value;
            const motivo = form.querySelector('[name="motivo"]').value;
            const resultado = DB.createTurno(user.id, fecha, hora, motivo);

            if (!resultado.ok) {
                state.turnoError = resultado.error;
                renderRoute();
                return;
            }

            navigate('/turno?msg=exitoso');
            return;
        }

        if (action === 'quick-buy') {
            const nombre = form.querySelector('[name="nombre"]').value;
            const dni = form.querySelector('[name="dni"]').value;
            const medicamento = form.querySelector('[name="medicamento"]').value;
            const receta = Number(form.querySelector('[name="receta"]').value);
            const resultado = DB.createCliente(nombre, dni, medicamento, receta);

            state.formResult = {
                ok: resultado.ok,
                nombre,
                medicamento,
                message: resultado.error === 'campos_obligatorios' ? 'Todos los campos son obligatorios.' : ''
            };

            navigate('/resultado');
            return;
        }

        if (action === 'product-save') {
            if (!user || user.rol !== 'admin') {
                navigate('/');
                return;
            }

            const id = Number(form.dataset.id) || 0;
            const checkbox = form.querySelector('[name="requiere_receta"]');
            const resultado = DB.saveProduct({
                id,
                nombre: form.querySelector('[name="nombre"]').value,
                descripcion: form.querySelector('[name="descripcion"]').value,
                precio: form.querySelector('[name="precio"]').value,
                stock: form.querySelector('[name="stock"]').value,
                requiere_receta: Boolean(checkbox && checkbox.checked)
            });

            if (!resultado.ok) {
                window.alert(resultado.error || 'No se pudo guardar el producto.');
                return;
            }

            navigate('/admin?seccion=productos&msg=ok');
        }
    }

    document.addEventListener('submit', (event) => {
        const form = event.target.closest('form[data-form]');
        if (!form) {
            return;
        }

        event.preventDefault();

        manejarFormulario(form.dataset.form, form).catch((error) => {
            console.error(error);
            window.alert('Ocurrió un error inesperado.');
        });
    });

    document.addEventListener('click', (event) => {
        const boton = event.target.closest('[data-action]');
        if (!boton) {
            return;
        }

        const accion = boton.dataset.action;

        if (accion === 'cart-remove') {
            event.preventDefault();
            const user = getUser();
            if (!user) {
                return;
            }
            if (window.confirm('¿Eliminar este producto?')) {
                DB.removeCartItem(user.id, Number(boton.dataset.id));
                navigate('/carrito');
            }
            return;
        }

        if (accion === 'admin-delete-product') {
            event.preventDefault();
            if (window.confirm('¿Eliminar este producto?')) {
                DB.deleteProduct(Number(boton.dataset.id));
                navigate('/admin?seccion=productos&msg=ok');
            }
        }
    });

    document.addEventListener('change', (event) => {
        const submit = event.target.closest('[data-change="submit-form"]');
        if (submit) {
            const form = submit.closest('form');
            if (form) {
                if (typeof form.requestSubmit === 'function') {
                    form.requestSubmit();
                } else {
                    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
                }
            }
            return;
        }

        const orderStatus = event.target.closest('[data-change="order-status"]');
        if (orderStatus) {
            const estado = orderStatus.value;
            if (!estado) {
                return;
            }
            DB.updateOrderStatus(Number(orderStatus.dataset.id), estado);
            navigate('/admin?seccion=pedidos&msg=ok');
            return;
        }

        const turnoStatus = event.target.closest('[data-change="turno-status"]');
        if (turnoStatus) {
            const estado = turnoStatus.value;
            if (!estado) {
                return;
            }
            DB.updateTurnoStatus(Number(turnoStatus.dataset.id), estado);
            navigate('/admin?seccion=turnos&msg=ok');
        }
    });

    window.addEventListener('hashchange', renderRoute);

    // -----------------------------------------------------------------------
    // Inicio
    // -----------------------------------------------------------------------
    function iniciar() {
        renderNav();
        renderRoute();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
