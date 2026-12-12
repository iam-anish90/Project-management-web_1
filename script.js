
const defaultData = {
    project: {
        name: "My Construction Project",
        location: "Butwal, Nepal",
        client: "Project Owner",
        budget: 5000000
    },
    tasks: [],
    materials: [],
    workers: [],
    expenses: [],
    reports: []
};

let data;

try {
    data = JSON.parse(localStorage.getItem("siteflow_data")) || defaultData;
} catch {
    data = structuredClone(defaultData);
}

let chart;

function save() {
    localStorage.setItem("siteflow_data", JSON.stringify(data));
    render();
}

function money(value) {
    return "NPR " + Number(value).toLocaleString("en-IN");
}

function safe(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#39;"
    })[c]);
}

function removeItem(section, id) {
    if (!confirm("Delete this record?")) return;
    data[section] = data[section].filter(item => item.id !== id);
    save();
}

function navigate(page) {
    document.querySelectorAll(".page").forEach(el => el.classList.add("hidden"));
    document.getElementById(page).classList.remove("hidden");

    document.querySelectorAll(".nav").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.page === page);
    });

    const titles = {
        dashboard: "Dashboard", tasks: "Work Planning",
        materials: "Materials", workers: "Workers",
        expenses: "Expenses", reports: "Daily Reports"
    };

    document.getElementById("pageTitle").textContent = titles[page];
}

document.querySelectorAll(".nav").forEach(btn => {
    btn.addEventListener("click", () => navigate(btn.dataset.page));
});

function editProject() {
    const name = prompt("Project name:", data.project.name);
    if (name === null) return;

    const location = prompt("Project location:", data.project.location);
    if (location === null) return;

    const client = prompt("Client name:", data.project.client);
    if (client === null) return;

    const budget = prompt("Project budget in NPR:", data.project.budget);
    if (budget === null || !Number.isFinite(Number(budget)) || Number(budget) < 0) {
        alert("Please enter a valid budget.");
        return;
    }

    data.project = {
        name: name.trim() || data.project.name,
        location: location.trim() || data.project.location,
        client: client.trim() || data.project.client,
        budget: Number(budget)
    };

    save();
}

document.getElementById("taskForm").addEventListener("submit", e => {
    e.preventDefault();
    data.tasks.push({
        id: crypto.randomUUID(),
        name: document.getElementById("taskName").value.trim(),
        date: document.getElementById("taskDate").value,
        status: "Pending"
    });
    e.target.reset();
    save();
});

document.getElementById("materialForm").addEventListener("submit", e => {
    e.preventDefault();
    const quantity = Number(document.getElementById("materialQty").value);
    if (quantity <= 0) return alert("Enter a valid quantity.");

    data.materials.push({
        id: crypto.randomUUID(),
        name: document.getElementById("materialName").value.trim(),
        quantity,
        unit: document.getElementById("materialUnit").value.trim()
    });
    e.target.reset();
    save();
});

document.getElementById("workerForm").addEventListener("submit", e => {
    e.preventDefault();
    const wage = Number(document.getElementById("workerWage").value);
    if (wage < 0) return alert("Enter a valid wage.");

    data.workers.push({
        id: crypto.randomUUID(),
        name: document.getElementById("workerName").value.trim(),
        role: document.getElementById("workerRole").value.trim(),
        wage
    });
    e.target.reset();
    save();
});

document.getElementById("expenseForm").addEventListener("submit", e => {
    e.preventDefault();
    const amount = Number(document.getElementById("expenseAmount").value);
    if (amount <= 0) return alert("Enter a valid expense.");

    data.expenses.push({
        id: crypto.randomUUID(),
        title: document.getElementById("expenseTitle").value.trim(),
        category: document.getElementById("expenseCategory").value,
        amount,
        date: new Date().toISOString().slice(0, 10)
    });
    e.target.reset();
    save();
});

document.getElementById("reportForm").addEventListener("submit", e => {
    e.preventDefault();
    data.reports.unshift({
        id: crypto.randomUUID(),
        date: document.getElementById("reportDate").value,
        work: document.getElementById("reportWork").value.trim(),
        issues: document.getElementById("reportIssues").value.trim(),
        tomorrow: document.getElementById("reportTomorrow").value.trim()
    });
    e.target.reset();
    save();
});

function render() {
    document.getElementById("projectName").textContent = data.project.name;
    document.getElementById("projectLocation").textContent = data.project.location;
    document.getElementById("client").textContent = data.project.client;

    const spent = data.expenses.reduce((sum, item) => sum + item.amount, 0);
    const completed = data.tasks.filter(t => t.status === "Completed").length;
    const progress = data.tasks.length
        ? Math.round(completed / data.tasks.length * 100) : 0;

    document.getElementById("budget").textContent = money(data.project.budget);
    document.getElementById("spent").textContent = money(spent);
    document.getElementById("remaining").textContent = money(data.project.budget - spent);
    document.getElementById("progress").textContent = progress + "%";
    document.getElementById("taskCount").textContent = data.tasks.length;
    document.getElementById("workerCount").textContent = data.workers.length;
    document.getElementById("materialCount").textContent = data.materials.length;

    renderTasks();
    renderMaterials();
    renderWorkers();
    renderExpenses();
    renderReports();
    renderChart();
}

function renderTasks() {
    document.getElementById("taskList").innerHTML = data.tasks.map(t => `
        <div class="item">
            <div><b>${safe(t.name)}</b><small>Deadline: ${safe(t.date)}</small></div>
            <select onchange="changeStatus('${t.id}', this.value)">
                ${["Pending", "In Progress", "Completed"].map(s =>
                    `<option ${t.status === s ? "selected" : ""}>${s}</option>`
                ).join("")}
            </select>
            <button class="danger" onclick="removeItem('tasks','${t.id}')">Delete</button>
        </div>
    `).join("") || "<p class='muted'>No activities added yet.</p>";
}

function changeStatus(id, status) {
    const task = data.tasks.find(t => t.id === id);
    if (task) task.status = status;
    save();
}

function renderMaterials() {
    document.getElementById("materialList").innerHTML = data.materials.map(m => `
        <div class="item">
            <div><b>${safe(m.name)}</b><small>Available: ${m.quantity} ${safe(m.unit)}</small></div>
            <button onclick="useMaterial('${m.id}')">Use Material</button>
            <button class="danger" onclick="removeItem('materials','${m.id}')">Delete</button>
        </div>
    `).join("") || "<p class='muted'>No materials recorded.</p>";
}

function useMaterial(id) {
    const item = data.materials.find(m => m.id === id);
    if (!item) return;

    const quantity = Number(prompt(`How much ${item.unit} do you want to use?`));
    if (!Number.isFinite(quantity) || quantity <= 0) return;
    if (quantity > item.quantity) return alert("Not enough stock.");

    item.quantity -= quantity;
    save();
}

function renderWorkers() {
    document.getElementById("workerList").innerHTML = data.workers.map(w => `
        <div class="item">
            <div><b>${safe(w.name)}</b><small>${safe(w.role)} · ${money(w.wage)}/day</small></div>
            <button class="danger" onclick="removeItem('workers','${w.id}')">Delete</button>
        </div>
    `).join("") || "<p class='muted'>No workers registered.</p>";
}

function renderExpenses() {
    document.getElementById("expenseList").innerHTML = data.expenses.map(x => `
        <div class="item">
            <div><b>${safe(x.title)}</b><small>${safe(x.category)} · ${safe(x.date)}</small></div>
            <strong>${money(x.amount)}</strong>
            <button class="danger" onclick="removeItem('expenses','${x.id}')">Delete</button>
        </div>
    `).join("") || "<p class='muted'>No expenses recorded.</p>";
}

function renderReports() {
    document.getElementById("reportList").innerHTML = data.reports.map(r => `
        <div class="item">
            <div>
                <b>${safe(r.date)}</b>
                <small>Completed: ${safe(r.work)}</small>
                <small>Issues: ${safe(r.issues || "None")}</small>
                <small>Tomorrow: ${safe(r.tomorrow || "Not specified")}</small>
            </div>
            <button class="danger" onclick="removeItem('reports','${r.id}')">Delete</button>
        </div>
    `).join("") || "<p class='muted'>No daily reports yet.</p>";
}

function renderChart() {
    const categories = ["Materials", "Labour", "Transportation", "Equipment", "Other"];
    const totals = categories.map(category =>
        data.expenses
            .filter(x => x.category === category)
            .reduce((sum, x) => sum + x.amount, 0)
    );

    const canvas = document.getElementById("expenseChart");
    if (chart) chart.destroy();

    chart = new Chart(canvas, {
        type: "doughnut",
        data: {
            labels: categories,
            datasets: [{
                data: totals,
                backgroundColor: ["#69a7ff", "#36cf9b", "#ffc46b", "#b68aff", "#ff7d91"],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: "bottom", labels: { color: "#dce6f5" } }
            }
        }
    });
}

render();
document.getElementById("reportDate").value = new Date().toISOString().slice(0, 10);
