document.addEventListener("DOMContentLoaded", function () {
    const tableElement = document.getElementById("plused");

    let currentData = {};
    let sortDirection = true; // true: descending, false: ascending
    let currentSortKey = "overall";

    const taskColumns = {
        basic: ["element", "visual", "spatial", "avg"],
        advanced: ["reasoning", "functional", "refusal", "avg"]
    };

    let currentDataset = "venusbench-gd";

    function loadDataset(datasetName) {
        currentDataset = datasetName;
        const jsonPath = `results/${datasetName}.json`;
        
        fetch(jsonPath)
            .then(response => response.json())
            .then(data => {
                currentData = data;
                sortAndRender(currentSortKey, sortDirection);
            })
            .catch(error => {
                console.error("Failed to fetch data:", error);
                tableElement.innerHTML = `<tr><td class='has-text-danger'>Error loading data.</td></tr>`;
            });
    }

    loadDataset(currentDataset);

    function sortAndRender(key, direction) {
        currentSortKey = key;
        sortDirection = direction;

        const sortedModels = Object.entries(currentData).sort((a, b) => {
            const aValue = getTaskValue(a[1], key);
            const bValue = getTaskValue(b[1], key);
            return direction ? bValue - aValue : aValue - bValue;
        });

        renderTable(sortedModels);
    }

    function renderTable(data) {
        // Build table header with multi-level structure
        let tableHeader = `
            <thead>
                <tr>
                    <th rowspan="2" class="sortable" data-key="model_name">Models</th>
                    <th colspan="4" class="header-group-basic">🟢 Basic Tasks</th>
                    <th colspan="4" class="header-group-advanced border-left-strong">🚀 Advanced Tasks</th>
                    <th rowspan="2" class="sortable border-left-strong" data-key="overall">Overall</th>
                </tr>
                <tr>
                    <th class="sortable" data-key="basic.element">Element</th>
                    <th class="sortable" data-key="basic.visual">Visual</th>
                    <th class="sortable" data-key="basic.spatial">Spatial</th>
                    <th class="sortable" data-key="basic.avg">Avg</th>
                    <th class="sortable border-left-strong" data-key="advanced.reasoning">Reasoning</th>
                    <th class="sortable" data-key="advanced.functional">Functional</th>
                    <th class="sortable" data-key="advanced.refusal">Refusal</th>
                    <th class="sortable" data-key="advanced.avg">Avg</th>
                </tr>
            </thead>
        `;

        // Build table body
        let tableBody = data.map(([modelName, modelData]) => {
            let modelDisplay = modelData.link 
                ? `<a href="${modelData.link}" target="_blank" class="model-link">${modelName}</a>` 
                : modelName;
            
            const basicValues = taskColumns.basic.map(task => 
                formatValue(modelData.results.basic[task], task === 'avg')
            ).join('');
            
            const advancedValues = taskColumns.advanced.map((task, index) => 
                formatValue(modelData.results.advanced[task], task === 'avg', index === 0)
            ).join('');
            
            const overall = formatValue(modelData.results.overall, true, true);

            return `
                <tr>
                    <td class="model-name">${modelDisplay}</td>
                    ${basicValues}
                    ${advancedValues}
                    ${overall}
                </tr>
            `;
        }).join("");

        tableElement.innerHTML = tableHeader + `<tbody>${tableBody}</tbody>`;
        addSortingEventListeners();
    }

    function formatValue(value, isHighlighted = false, isGroupStart = false) {
        const formatted = value.toFixed(2);
        const classes = [];
        if (isHighlighted) classes.push('overall-avg-value');
        if (isGroupStart) classes.push('border-left-strong');
        
        const className = classes.join(' ');
        return `<td class="${className}">${formatted}</td>`;
    }

    function addSortingEventListeners() {
        document.querySelectorAll("th.sortable").forEach(header => {
            const key = header.getAttribute("data-key");
            header.classList.remove("sorted-asc", "sorted-desc");
            if (key === currentSortKey) {
                header.classList.add(sortDirection ? "sorted-desc" : "sorted-asc");
            }

            header.addEventListener("click", () => {
                const newDirection = key === currentSortKey ? !sortDirection : true;
                sortAndRender(key, newDirection);
            });
        });
    }

    function getTaskValue(model, key) {
        if (key === "overall") return model.results.overall || 0;
        if (key === "model_name") return 0; // Don't sort by name numerically
        
        // Handle nested keys like "basic.element"
        const parts = key.split('.');
        if (parts.length === 2) {
            const [taskType, taskName] = parts;
            return model.results[taskType]?.[taskName] || 0;
        }
        
        return 0;
    }
});
