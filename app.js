const CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQjyHKzRo5Ui-_22eAZGmnKkGGu93jGto8OVwIVlG592AI8ToSTLQ-Wxv0G26HwH28GFUXPG8X5P9Xc/pub?gid=1912721389&single=true&output=csv";

const fallbackRows = [
  ["USR-01","Jerez de la Frontera","11405","Desempleada","42"],
  ["USR-02","Jerez de la Frontera","11405","Activo","55"],
  ["USR-03","Jerez de la Frontera","11405","Estudiante","17"],
  ["USR-04","Jerez de la Frontera","11405","Jubilado","68"],
  ["USR-05","Jerez de la Frontera","11405","Estudiante","18"],
  ["USR-06","Jerez de la Frontera","11405","Activo","31"],
  ["USR-07","Jerez de la Frontera","11405","Estudiante","15"],
  ["USR-08","Jerez de la Frontera","11405","Desempleado","35"],
  ["USR-09","Jerez de la Frontera","11405","Activa","50"],
  ["USR-10","Algeciras","11204","Jubilado","64"],
  ["USR-11","Algeciras","11204","Desempleada","19"],
  ["USR-12","Algeciras","11204","Jubilado","77"],
  ["USR-13","Algeciras","11204","Estudiante","12"],
  ["USR-14","Algeciras","11204","Activo","37"],
  ["USR-15","Algeciras","11204","Estudiante","24"],
  ["USR-16","Algeciras","11204","Activo","46"],
  ["USR-17","Algeciras","11204","Desempleada","33"],
  ["USR-18","Chiclana de la Frontera","11130","Activo","56"],
  ["USR-19","Chiclana de la Frontera","11130","Desempleada","21"],
  ["USR-20","Chiclana de la Frontera","11130","Activo","28"],
  ["USR-21","Chiclana de la Frontera","11130","Activa","38"],
  ["USR-22","Chiclana de la Frontera","11130","Estudiante","10"],
  ["USR-23","Chiclana de la Frontera","11130","Desempleada","45"],
  ["USR-24","Chiclana de la Frontera","11130","Activo","23"],
  ["USR-25","Chiclana de la Frontera","11130","Jubilada","71"],
  ["USR-26","San Fernando","11100","Activo","34"],
  ["USR-27","San Fernando","11100","Desempleada","47"],
  ["USR-28","San Fernando","11100","Estudiante","16"],
  ["USR-29","San Fernando","11100","Activa","59"],
  ["USR-30","San Fernando","11100","Activo","27"],
  ["USR-31","San Fernando","11100","Activa","52"],
  ["USR-32","San Fernando","11100","Activo","25"],
  ["USR-33","San Fernando","11100","Estudiante","14"]
];

function parseCsv(text) {
  const rows = text.trim().split(/\r?\n/).map(line => {
    const values = [];
    let value = "";
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"' && line[i + 1] === '"') { value += '"'; i++; }
      else if (char === '"') quoted = !quoted;
      else if (char === "," && !quoted) { values.push(value.trim()); value = ""; }
      else value += char;
    }
    values.push(value.trim());
    return values;
  });
  return rows.slice(1).filter(row => row.length >= 5).map(row => ({
    code: row[0],
    population: row[1],
    postalCode: row[2],
    status: row[3],
    age: Number(row[4])
  }));
}

function countBy(items, key) {
  return items.reduce((acc, item) => {
    acc[item[key]] = (acc[item[key]] || 0) + 1;
    return acc;
  }, {});
}

function normalizeStatus(status) {
  const value = status.toLowerCase();
  if (value.startsWith("activo") || value.startsWith("activa")) return "Activo";
  if (value.startsWith("desempleado") || value.startsWith("desempleada")) return "Desempleado";
  if (value.startsWith("estudiante")) return "Estudiante";
  if (value.startsWith("jubilado") || value.startsWith("jubilada")) return "Jubilado";
  return status;
}

function renderPopulation(data) {
  const counts = countBy(data.map(item => ({ population: item.population })), "population");
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...entries.map(([, count]) => count));
  const chart = document.getElementById("populationChart");
  chart.innerHTML = entries.map(([name, count]) => `
    <div class="bar-column">
      <span class="bar-value">${count}</span>
      <div class="bar" data-height="${(count / max) * 168}"></div>
      <span class="bar-label">${name}</span>
    </div>
  `).join("");
  requestAnimationFrame(() => {
    chart.querySelectorAll(".bar").forEach(bar => bar.style.height = `${bar.dataset.height}px`);
  });
}

function renderAge(data) {
  const average = Math.round(data.reduce((sum, item) => sum + item.age, 0) / data.length);
  const groups = [
    ["Menores", data.filter(item => item.age < 18).length],
    ["18–34", data.filter(item => item.age >= 18 && item.age <= 34).length],
    ["35–59", data.filter(item => item.age >= 35 && item.age <= 59).length],
    ["60+", data.filter(item => item.age >= 60).length]
  ];
  const total = data.length;
  let cursor = 0;
  const colors = ["#73563b", "#a58b70", "#e0d5c2", "#171512"];
  const stops = groups.map(([, count], index) => {
    const start = cursor;
    cursor += count / total * 100;
    return `${colors[index]} ${start}% ${cursor}%`;
  });
  document.getElementById("ageDonut").style.background = `conic-gradient(${stops.join(",")})`;
  document.getElementById("ageCenter").textContent = average;
  document.getElementById("averageAge").textContent = average;
  document.getElementById("oldestAge").textContent = Math.max(...data.map(item => item.age));
  document.getElementById("ageLegend").innerHTML = groups.map(([name, count], index) => `
    <div class="legend-item">
      <span class="legend-dot" style="background:${colors[index]}"></span>
      <span>${name}</span>
      <strong>${Math.round(count / total * 100)}%</strong>
    </div>
  `).join("");
}

function renderStatus(data) {
  const normalized = data.map(item => ({ ...item, status: normalizeStatus(item.status) }));
  const counts = countBy(normalized, "status");
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const chart = document.getElementById("statusChart");
  chart.innerHTML = entries.map(([name, count]) => `
    <div class="status-row">
      <span>${name}</span>
      <div class="status-track"><div class="status-fill" data-width="${count / data.length * 100}%"></div></div>
      <span class="status-value">${Math.round(count / data.length * 100)}%</span>
    </div>
  `).join("");
  requestAnimationFrame(() => chart.querySelectorAll(".status-fill").forEach(fill => fill.style.width = fill.dataset.width));
}

function renderTable(data) {
  const rows = data.slice(-5).reverse();
  document.getElementById("recordsTable").innerHTML = rows.map(item => `
    <tr>
      <td>${item.code}</td>
      <td>${item.population}</td>
      <td>${item.age}</td>
      <td>${item.status}</td>
    </tr>
  `).join("");
}

function renderDashboard(data) {
  document.getElementById("totalRecords").textContent = data.length;
  document.getElementById("populationCount").textContent = new Set(data.map(item => item.population)).size;
  renderPopulation(data);
  renderAge(data);
  renderStatus(data);
  renderTable(data);
  animateNumber(document.getElementById("totalRecords"), data.length);
  animateNumber(document.getElementById("populationCount"), new Set(data.map(item => item.population)).size);
}

function animateNumber(element, target) {
  if (!element || !Number.isFinite(target)) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    element.textContent = target;
    return;
  }
  const duration = 850;
  const start = performance.now();
  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = Math.round(target * eased);
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

async function loadData(showToast = false) {
  const refresh = document.getElementById("refreshButton");
  refresh.classList.add("loading");
  try {
    const response = await fetch(CSV_URL, { cache: "no-store" });
    if (!response.ok) throw new Error("No se pudo conectar con Google Sheets");
    const data = parseCsv(await response.text());
    if (!data.length) throw new Error("La hoja no contiene registros");
    renderDashboard(data);
  } catch (error) {
    const data = fallbackRows.map(row => ({
      code: row[0], population: row[1], postalCode: row[2], status: row[3], age: Number(row[4])
    }));
    renderDashboard(data);
  } finally {
    refresh.classList.remove("loading");
    if (showToast) {
      const toast = document.getElementById("toast");
      toast.classList.add("show");
      setTimeout(() => toast.classList.remove("show"), 2200);
    }
  }
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    const navItems = [...document.querySelectorAll(".nav-item")];
    const currentIndex = navItems.findIndex(item => item.classList.contains("active"));
    const nextIndex = navItems.indexOf(button);
    const direction = nextIndex >= currentIndex ? "right" : "left";
    const enteringDirection = direction === "right" ? "view-enter-right" : "view-enter-left";

    navItems.forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    const titles = { overview: "Resumen general", population: "Poblaciones", age: "Distribución por edad", status: "Situación laboral" };
    const view = button.dataset.section;
    const dashboard = document.getElementById("dashboard");
    dashboard.style.setProperty("--slide-direction", direction === "right" ? "42px" : "-42px");
    dashboard.classList.remove("view-enter-left", "view-enter-right");
    dashboard.classList.add("view-switching");

    window.setTimeout(() => {
      dashboard.dataset.view = view;
      dashboard.querySelectorAll("[data-view]").forEach(element => {
        const views = element.dataset.view.split(" ");
        element.classList.toggle("hidden-view", !views.includes(view));
      });
      dashboard.classList.remove("view-switching");
      void dashboard.offsetWidth;
      dashboard.classList.add(enteringDirection);
      window.setTimeout(() => dashboard.classList.remove(enteringDirection), 460);
    }, 180);

    document.getElementById("pageTitle").textContent = titles[button.dataset.section];
    if (button.dataset.section === "overview") window.scrollTo({ top: 0, behavior: "smooth" });
    else window.scrollTo({ top: 112, behavior: "smooth" });
  });
});

document.getElementById("refreshButton").addEventListener("click", () => loadData(true));
loadData();
