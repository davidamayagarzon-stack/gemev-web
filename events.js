/**
 * Agenda de eventos de GEMEV
 *
 * Cómo agregar un nuevo evento:
 * Añade un nuevo objeto dentro del arreglo `window.GEMEV_EVENTS`.
 *
 * Campos obligatorios:
 *   - date: "YYYY-MM-DD" (ejemplo: "2026-12-18")
 *   - title: Título del evento
 *
 * Campos opcionales:
 *   - endDate: "YYYY-MM-DD" (para eventos de varios días)
 *   - badge: Etiqueta superior (por defecto: "ABIERTO AL PÚBLICO")
 *   - time: Horario del encuentro (ejemplo: "11:00 a. m. · hora de Bogotá")
 *   - location: Lugar o enlace (ejemplo: "Bogotá · sitio por confirmar")
 *   - modality: Modalidad (ejemplo: "Presencial" o "Virtual")
 *   - description: Resumen breve del evento
 *   - ctaLabel: Texto del botón (por defecto: "Consultar información")
 *   - ctaUrl: Destino del botón (por defecto: "#contacto", o una URL https://...)
 */
window.GEMEV_EVENTS = [
  {
    date: "2026-11-19",
    badge: "ABIERTO AL PÚBLICO",
    title: "Charla: ¿Quiénes somos?",
    time: "11:00 a. m. · hora de Bogotá",
    location: "Bogotá · sitio por confirmar",
    description:
      "Un conversatorio para conocer quiénes somos en GEMEV y el trabajo que hacemos. Abierto a todo público.",
    ctaLabel: "Consultar información",
    ctaUrl: "#contacto"
  }
];
