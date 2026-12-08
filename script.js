const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".main-nav");
const yearEl = document.getElementById("year");
const calendarMonthLabel = document.getElementById("calendar-month");
const calendarDays = document.getElementById("calendar-days");
const calendarPrevBtn = document.getElementById("calendar-prev");
const calendarNextBtn = document.getElementById("calendar-next");
const calendarTodayBtn = document.getElementById("calendar-today");
const eventsPanel = document.getElementById("events-panel");
const contactForm = document.getElementById("contact-form");
const contactFormStatus = document.getElementById("contact-form-status");
const contactSubject = document.getElementById("contact-subject");
const navLinks = document.querySelectorAll(".main-nav a[href^='#']");
const observedSections = Array.from(navLinks)
  .map(link => document.querySelector(link.getAttribute("href")))
  .filter(Boolean)
  .sort((first, second) => first.offsetTop - second.offsetTop);
const siteHeader = document.querySelector(".site-header");

const setActiveLink = (sectionId) => {
  navLinks.forEach(link => {
    const isActive = link.getAttribute("href") === `#${sectionId}`;
    link.classList.toggle("active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  });
};

const closeMenu = () => {
  if (!nav) return;
  nav.classList.remove("open");
  if (menuToggle) {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Abrir menú");
  }
};

if (menuToggle && nav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
  });
}

navLinks.forEach(link => {
  link.addEventListener("click", closeMenu);
});

const updateActiveLink = () => {
  const activationLine = (siteHeader ? siteHeader.offsetHeight : 0) + window.innerHeight * 0.2;
  const currentSection = observedSections.reduce((current, section) => {
    return section.getBoundingClientRect().top <= activationLine ? section : current;
  }, observedSections[0]);

  if (currentSection) setActiveLink(currentSection.id);
};

let scrollUpdatePending = false;
window.addEventListener("scroll", () => {
  if (scrollUpdatePending) return;
  scrollUpdatePending = true;
  window.requestAnimationFrame(() => {
    updateActiveLink();
    scrollUpdatePending = false;
  });
}, { passive: true });

window.addEventListener("resize", updateActiveLink);
updateActiveLink();

document.addEventListener("click", (event) => {
  if (!nav || !menuToggle) return;
  if (!nav.contains(event.target) && !menuToggle.contains(event.target)) {
    closeMenu();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 700) closeMenu();
});

if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

const SHORT_MONTHS = [
  "ENE", "FEB", "MAR", "ABR", "MAY", "JUN",
  "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"
];

const parseIsoDate = (value) => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const [year, month, day] = trimmed.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
};

const toDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const sanitizeUrl = (url) => {
  if (typeof url !== "string" || !url.trim()) return "#contacto";
  const trimmed = url.trim();
  if (
    trimmed.startsWith("#") ||
    trimmed.startsWith("/") ||
    /^https?:\/\//i.test(trimmed) ||
    /^mailto:/i.test(trimmed)
  ) {
    return trimmed;
  }
  return "#contacto";
};

const normalizeEvent = (rawEvent, index) => {
  if (!rawEvent || typeof rawEvent !== "object") return null;
  const startDate = parseIsoDate(rawEvent.date);
  const title = typeof rawEvent.title === "string" ? rawEvent.title.trim() : "";

  if (!startDate || !title) {
    console.warn(`GEMEV_EVENTS[${index}] omitido: requiere "date" (YYYY-MM-DD) y "title".`, rawEvent);
    return null;
  }

  const parsedEnd = rawEvent.endDate ? parseIsoDate(rawEvent.endDate) : null;
  const effectiveEnd = parsedEnd && parsedEnd >= startDate ? parsedEnd : startDate;

  return {
    id: rawEvent.id || `${toDateKey(startDate)}-${index}`,
    date: toDateKey(startDate),
    endDate: toDateKey(effectiveEnd),
    startDate,
    effectiveEnd,
    badge: (rawEvent.badge || rawEvent.category || "ABIERTO AL PÚBLICO").trim(),
    title,
    time: typeof rawEvent.time === "string" ? rawEvent.time.trim() : "",
    location: typeof rawEvent.location === "string" ? rawEvent.location.trim() : "",
    modality: typeof rawEvent.modality === "string" ? rawEvent.modality.trim() : "",
    description: typeof rawEvent.description === "string" ? rawEvent.description.trim() : "",
    ctaLabel: (rawEvent.ctaLabel || "Consultar información").trim(),
    ctaUrl: sanitizeUrl(rawEvent.ctaUrl)
  };
};

if (calendarMonthLabel && calendarDays && eventsPanel) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = toDateKey(today);

  let rawEventsList = Array.isArray(window.GEMEV_EVENTS) ? [...window.GEMEV_EVENTS] : [];
  let events = [];
  let eventsByDate = new Map();

  let viewedYear = today.getFullYear();
  let viewedMonth = today.getMonth();
  let selectedDateKey = null;

  const rebuildIndex = () => {
    events = rawEventsList
      .map((item, idx) => normalizeEvent(item, idx))
      .filter(Boolean)
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime() || a.effectiveEnd.getTime() - b.effectiveEnd.getTime());

    eventsByDate = new Map();
    events.forEach(ev => {
      const cursor = new Date(ev.startDate);
      let guard = 0;
      while (cursor <= ev.effectiveEnd && guard < 60) {
        const key = toDateKey(cursor);
        if (!eventsByDate.has(key)) {
          eventsByDate.set(key, []);
        }
        eventsByDate.get(key).push(ev);
        cursor.setDate(cursor.getDate() + 1);
        guard += 1;
      }
    });
  };

  const prefillEventsContact = () => {
    if (contactSubject && !contactSubject.value) {
      contactSubject.value = "Eventos";
    }
  };

  const createCtaLink = (label, url) => {
    const link = document.createElement("a");
    link.className = "button button-outline";
    link.href = url;
    link.append(document.createTextNode(`${label} `));

    const arrow = document.createElement("span");
    arrow.textContent = "→";
    link.appendChild(arrow);

    if (/^https?:\/\//i.test(url)) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    } else if (url === "#contacto") {
      link.addEventListener("click", prefillEventsContact);
    }

    return link;
  };

  const formatEventDateBadge = (ev) => {
    const startWeekday = ev.startDate.toLocaleDateString("es-CO", { weekday: "long" }).toUpperCase();
    const startMonthShort = SHORT_MONTHS[ev.startDate.getMonth()];
    const yearSuffix = ev.startDate.getFullYear() !== viewedYear ? ` ${ev.startDate.getFullYear()}` : "";

    if (ev.date === ev.endDate) {
      return {
        leading: startWeekday,
        dayNumber: String(ev.startDate.getDate()),
        trailing: `${startMonthShort}${yearSuffix}`
      };
    }

    const sameMonth =
      ev.startDate.getFullYear() === ev.effectiveEnd.getFullYear() &&
      ev.startDate.getMonth() === ev.effectiveEnd.getMonth();

    if (sameMonth) {
      return {
        leading: startWeekday,
        dayNumber: `${ev.startDate.getDate()}–${ev.effectiveEnd.getDate()}`,
        trailing: `${startMonthShort}${yearSuffix}`
      };
    }

    const endMonthShort = SHORT_MONTHS[ev.effectiveEnd.getMonth()];
    return {
      leading: `${ev.startDate.getDate()} ${startMonthShort}`,
      dayNumber: "→",
      trailing: `${ev.effectiveEnd.getDate()} ${endMonthShort}${yearSuffix}`
    };
  };

  const createEventCard = (ev, options = {}) => {
    const isPast = ev.effectiveEnd < today;
    const isLive = ev.startDate <= today && ev.effectiveEnd >= today;

    const article = document.createElement("article");
    article.className = "upcoming-event";
    if (isPast) article.classList.add("is-past-event");
    article.dataset.calendarDate = ev.date;

    const topRow = document.createElement("div");
    topRow.className = "event-card-top";

    const eyebrow = document.createElement("p");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = ev.badge;
    topRow.appendChild(eyebrow);

    if (isLive || isPast) {
      const statusPill = document.createElement("span");
      statusPill.className = `event-status-pill${isLive ? " is-live" : ""}`;
      statusPill.textContent = isLive ? "En curso / Hoy" : "Realizado";
      topRow.appendChild(statusPill);
    }

    article.appendChild(topRow);

    const badgeParts = formatEventDateBadge(ev);
    const timeEl = document.createElement("time");
    timeEl.className = "event-date";
    timeEl.dateTime = ev.date;

    const leadingSpan = document.createElement("span");
    leadingSpan.textContent = badgeParts.leading;
    const dayStrong = document.createElement("strong");
    dayStrong.textContent = badgeParts.dayNumber;
    const trailingSpan = document.createElement("span");
    trailingSpan.textContent = badgeParts.trailing;

    timeEl.append(leadingSpan, dayStrong, trailingSpan);
    article.appendChild(timeEl);

    const titleEl = document.createElement("h3");
    titleEl.textContent = ev.title;
    article.appendChild(titleEl);

    const metaEntries = [
      ev.time ? ["Hora:", ev.time] : null,
      ev.location ? ["Lugar:", ev.location] : null,
      ev.modality ? ["Modalidad:", ev.modality] : null
    ].filter(Boolean);

    if (metaEntries.length > 0) {
      const metaList = document.createElement("ul");
      metaList.className = "event-meta";
      metaEntries.forEach(([label, val]) => {
        const li = document.createElement("li");
        const strong = document.createElement("strong");
        strong.textContent = `${label} `;
        li.append(strong, document.createTextNode(val));
        metaList.appendChild(li);
      });
      article.appendChild(metaList);
    }

    if (ev.description) {
      const desc = document.createElement("p");
      desc.className = "event-description";
      desc.textContent = ev.description;
      article.appendChild(desc);
    }

    const actions = document.createElement("div");
    actions.className = "event-actions";
    actions.appendChild(createCtaLink(ev.ctaLabel, ev.ctaUrl));

    if (options.showCalendarJump) {
      const jumpBtn = document.createElement("button");
      jumpBtn.type = "button";
      jumpBtn.className = "event-jump-btn";
      const targetMonthLabel = ev.startDate.toLocaleDateString("es-CO", {
        month: "long",
        year: "numeric"
      });
      jumpBtn.textContent = `Ver en ${targetMonthLabel} →`;
      jumpBtn.addEventListener("click", () => {
        goToMonth(ev.startDate.getFullYear(), ev.startDate.getMonth(), ev.date);
      });
      actions.appendChild(jumpBtn);
    }

    article.appendChild(actions);
    return article;
  };

  const renderCalendar = () => {
    const monthStart = new Date(viewedYear, viewedMonth, 1);
    const monthLabel = monthStart.toLocaleDateString("es-CO", {
      month: "long",
      year: "numeric"
    });
    const weekdayOffset = (monthStart.getDay() + 6) % 7;
    const daysInMonth = new Date(viewedYear, viewedMonth + 1, 0).getDate();
    const cellCount = Math.ceil((weekdayOffset + daysInMonth) / 7) * 7;

    calendarMonthLabel.textContent = monthLabel;
    calendarDays.setAttribute("aria-label", `Calendario de ${monthLabel}`);

    if (calendarTodayBtn) {
      const isCurrentMonth =
        viewedYear === today.getFullYear() &&
        viewedMonth === today.getMonth() &&
        !selectedDateKey;
      calendarTodayBtn.disabled = isCurrentMonth;
    }

    calendarDays.replaceChildren();

    for (let index = 0; index < cellCount; index += 1) {
      const cellDate = new Date(viewedYear, viewedMonth, index - weekdayOffset + 1);
      const isOutsideMonth = cellDate.getMonth() !== viewedMonth;

      if (isOutsideMonth) {
        const outsideEl = document.createElement("span");
        outsideEl.className = "calendar-day outside-month";
        outsideEl.textContent = String(cellDate.getDate());
        outsideEl.setAttribute("aria-hidden", "true");
        calendarDays.appendChild(outsideEl);
        continue;
      }

      const dateKey = toDateKey(cellDate);
      const dayEvents = eventsByDate.get(dateKey) || [];
      const isToday = dateKey === todayKey;
      const isSelected = dateKey === selectedDateKey;
      const humanDate = cellDate.toLocaleDateString("es-CO", {
        weekday: "long",
        day: "numeric",
        month: "long"
      });

      if (dayEvents.length > 0) {
        const dayBtn = document.createElement("button");
        dayBtn.type = "button";
        dayBtn.className = "calendar-day has-event";
        if (isToday) dayBtn.classList.add("is-today");
        if (isSelected) dayBtn.classList.add("is-selected");
        if (dayEvents.length > 1) dayBtn.dataset.eventCount = String(dayEvents.length);
        dayBtn.textContent = String(cellDate.getDate());
        dayBtn.setAttribute("aria-pressed", String(isSelected));
        dayBtn.setAttribute(
          "aria-label",
          `${isToday ? "Hoy, " : ""}${humanDate}: ${dayEvents.map(ev => ev.title).join(", ")}`
        );
        dayBtn.addEventListener("click", () => {
          selectedDateKey = selectedDateKey === dateKey ? null : dateKey;
          render();
        });
        calendarDays.appendChild(dayBtn);
      } else {
        const daySpan = document.createElement("span");
        daySpan.className = "calendar-day";
        if (isToday) {
          daySpan.classList.add("is-today");
          daySpan.setAttribute("aria-current", "date");
          daySpan.setAttribute("aria-label", `Hoy, ${humanDate}`);
        }
        daySpan.textContent = String(cellDate.getDate());
        calendarDays.appendChild(daySpan);
      }
    }
  };

  const renderEventsPanel = () => {
    eventsPanel.replaceChildren();

    const monthStart = new Date(viewedYear, viewedMonth, 1);
    const monthEnd = new Date(viewedYear, viewedMonth + 1, 0);
    const monthLabel = monthStart.toLocaleDateString("es-CO", {
      month: "long",
      year: "numeric"
    });

    if (selectedDateKey) {
      const selectedEvents = eventsByDate.get(selectedDateKey) || [];
      const selectedDate = parseIsoDate(selectedDateKey);

      if (selectedEvents.length > 0 && selectedDate) {
        const bar = document.createElement("div");
        bar.className = "events-panel-bar";

        const label = document.createElement("span");
        label.textContent = `Eventos del ${selectedDate.toLocaleDateString("es-CO", {
          day: "numeric",
          month: "long"
        })}`;

        const clearBtn = document.createElement("button");
        clearBtn.type = "button";
        clearBtn.className = "events-filter-reset";
        clearBtn.textContent = "Ver todo el mes ×";
        clearBtn.addEventListener("click", () => {
          selectedDateKey = null;
          render();
        });

        bar.append(label, clearBtn);
        eventsPanel.appendChild(bar);

        selectedEvents.forEach(ev => {
          eventsPanel.appendChild(createEventCard(ev));
        });
        return;
      }

      selectedDateKey = null;
    }

    const monthEvents = events.filter(
      ev => ev.startDate <= monthEnd && ev.effectiveEnd >= monthStart
    );

    if (monthEvents.length > 0) {
      if (monthEvents.length > 1) {
        const bar = document.createElement("div");
        bar.className = "events-panel-bar";
        const countLabel = document.createElement("span");
        countLabel.textContent = `${monthEvents.length} eventos en ${monthLabel}`;
        bar.appendChild(countLabel);
        eventsPanel.appendChild(bar);
      }

      monthEvents.forEach(ev => {
        eventsPanel.appendChild(createEventCard(ev));
      });
      return;
    }

    const upcomingEvents = events.filter(ev => ev.effectiveEnd >= today);
    if (upcomingEvents.length > 0) {
      const nextEvent = upcomingEvents[0];
      const bar = document.createElement("div");
      bar.className = "events-panel-bar";

      const notice = document.createElement("span");
      notice.textContent = `Sin eventos en ${monthLabel} · Próximo encuentro:`;
      bar.appendChild(notice);
      eventsPanel.appendChild(bar);

      eventsPanel.appendChild(createEventCard(nextEvent, { showCalendarJump: true }));
      return;
    }

    const emptyCard = document.createElement("article");
    emptyCard.className = "upcoming-event empty-events-card";

    const eyebrow = document.createElement("p");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = "AGENDA EN ACTUALIZACIÓN";

    const heading = document.createElement("h3");
    heading.textContent = `Sin eventos programados en ${monthLabel}`;

    const description = document.createElement("p");
    description.className = "event-description";
    description.textContent =
      "Estamos preparando los próximos encuentros abiertos para conectar con el ecosistema de electromovilidad en Colombia. ¿Quieres proponer un espacio o recibir novedades?";

    const actions = document.createElement("div");
    actions.className = "event-actions";
    actions.appendChild(createCtaLink("Consultar próximos espacios", "#contacto"));

    if (events.length > 0) {
      const latestEvent = events[events.length - 1];
      const jumpBtn = document.createElement("button");
      jumpBtn.type = "button";
      jumpBtn.className = "event-jump-btn";
      const shortDate = `${latestEvent.startDate.getDate()} ${SHORT_MONTHS[latestEvent.startDate.getMonth()].toLowerCase()} ${latestEvent.startDate.getFullYear()}`;
      jumpBtn.textContent = `‹ Ver evento reciente (${shortDate})`;
      jumpBtn.addEventListener("click", () => {
        goToMonth(
          latestEvent.startDate.getFullYear(),
          latestEvent.startDate.getMonth(),
          latestEvent.date
        );
      });
      actions.appendChild(jumpBtn);
    }

    emptyCard.append(eyebrow, heading, description, actions);
    eventsPanel.appendChild(emptyCard);
  };

  const render = () => {
    renderCalendar();
    renderEventsPanel();
  };

  const goToMonth = (year, month, dateKeyToSelect = null) => {
    const target = new Date(year, month, 1);
    viewedYear = target.getFullYear();
    viewedMonth = target.getMonth();
    selectedDateKey = dateKeyToSelect;
    render();
  };

  if (calendarPrevBtn) {
    calendarPrevBtn.addEventListener("click", () => {
      goToMonth(viewedYear, viewedMonth - 1);
    });
  }

  if (calendarNextBtn) {
    calendarNextBtn.addEventListener("click", () => {
      goToMonth(viewedYear, viewedMonth + 1);
    });
  }

  if (calendarTodayBtn) {
    calendarTodayBtn.addEventListener("click", () => {
      goToMonth(today.getFullYear(), today.getMonth(), null);
    });
  }

  rebuildIndex();
  render();

  window.GEMEV_CALENDAR = {
    addEvent: (newEvent, { jumpToEvent = false } = {}) => {
      rawEventsList.push(newEvent);
      window.GEMEV_EVENTS = rawEventsList;
      rebuildIndex();
      const parsed = parseIsoDate(newEvent && newEvent.date);
      if (jumpToEvent && parsed) {
        goToMonth(parsed.getFullYear(), parsed.getMonth(), toDateKey(parsed));
      } else {
        render();
      }
    },
    setEvents: (nextEvents) => {
      rawEventsList = Array.isArray(nextEvents) ? [...nextEvents] : [];
      window.GEMEV_EVENTS = rawEventsList;
      selectedDateKey = null;
      rebuildIndex();
      render();
    },
    getEvents: () => [...events],
    goToMonth,
    goToToday: () => goToMonth(today.getFullYear(), today.getMonth(), null)
  };
}

if (contactForm && contactFormStatus) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(contactForm);
    const subject = formData.get("subject");
    const message = [
      `Nombre: ${formData.get("name")}`,
      `Empresa: ${formData.get("company")}`,
      `Correo electrónico: ${formData.get("email")}`,
      `Teléfono: ${formData.get("phone") || "No indicado"}`,
      `Asunto: ${subject}`,
      "",
      "Descripción:",
      formData.get("description")
    ].join("\n");
    const emailParameters = new URLSearchParams({
      subject: `Contacto GEMEV: ${subject}`,
      body: message
    });

    contactFormStatus.dataset.state = "info";
    contactFormStatus.textContent = "Se abrirá tu aplicación de correo con el mensaje listo. Recuerda pulsar Enviar.";
    window.location.href = `mailto:contacto@gemev.co?${emailParameters.toString()}`;
  });
}
