console.log("Charts loaded");

Chart.defaults.font.size = 13;
Chart.defaults.color = "#333";

fetch("/api/sleep")
  .then(r => r.json())
  .then(data => {
    new Chart(sleepChart, {
      type: "line",
      data: {
        labels: data.map((_, i) => i + 1),
        datasets: [{
          label: "Sleep (hrs)",
          data: data,
          borderColor: "rgba(54, 162, 235, 0.9)",
          backgroundColor: "rgba(54, 162, 235, 0.3)",
          tension: 0.3,
          fill: true,
          pointRadius: 0
        }]
      }
    });
  });

fetch("/api/study_perf")
  .then(r => r.json())
  .then(data => {
    new Chart(studyChart, {
      type: "scatter",
      data: {
        datasets: [{
          label: "Study vs Grades",
          data: data.study.map((x, i) => ({ x, y: data.grades[i] })),
          backgroundColor: "rgba(75, 192, 192, 0.7)"
        }]
      },
      options: {
        scales: {
          x: { title: { display: true, text: "Study Hours" } },
          y: { title: { display: true, text: "Grades" } }
        }
      }
    });
  });

fetch("/api/stress_perf")
  .then(r => r.json())
  .then(data => {
    new Chart(stressChart, {
      type: "scatter",
      data: {
        datasets: [{
          label: "Stress vs Grades",
          data: data.stress.map((x, i) => ({ x: Number(x), y: data.grades[i] })),
          backgroundColor: "rgba(255, 99, 132, 0.7)"
        }]
      },
      options: {
        scales: {
          x: { title: { display: true, text: "Stress Level" } },
          y: { title: { display: true, text: "Grades" } }
        }
      }
    });
  });

let lifestyleChartInstance = null;
let lifestyleData = null;

fetch("/api/lifestyle_perf")
  .then(r => r.json())
  .then(data => {
    lifestyleData = data;
    renderLifestyleChart("all");
  });

function renderLifestyleChart(filter) {
  const ctx = document.getElementById("lifestyleChart").getContext("2d");

  
  let points = lifestyleData.study.map((s, i) => ({
    x: s, 
    y: lifestyleData.grades[i],
    r: lifestyleData.sleep[i] * 1.5, 
    stress: lifestyleData.stress[i] 
  }));

  if (filter !== "all") {
    const stressMap = { "low": 1, "moderate": 2, "high": 3 };
    const targetStress = stressMap[filter];
    points = points.filter(p => p.stress === targetStress);
  }

  const colors = points.map(p => {
    if (p.stress === 1) return "rgba(75, 192, 192, 0.7)"; 
    if (p.stress === 2) return "rgba(255, 205, 86, 0.7)"; 
    if (p.stress === 3) return "rgba(255, 99, 132, 0.7)"; 
    return "rgba(201, 203, 207, 0.7)";
  });

  if (lifestyleChartInstance) {
    lifestyleChartInstance.destroy();
  }

  lifestyleChartInstance = new Chart(ctx, {
    type: "bubble",
    data: {
      datasets: [{
        label: "Student Lifestyle Data",
        data: points,
        backgroundColor: colors,
        borderColor: colors.map(c => c.replace("0.7", "1")),
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          title: { display: true, text: "Study Hours (per day)" },
          min: 0
        },
        y: {
          title: { display: true, text: "Grades" },
          min: 0,
          max: 100
        }
      },
      plugins: {
        tooltip: {
          callbacks: {
            label: function (context) {
              const p = context.raw;
              return `Study: ${p.x}h, Grade: ${p.y}, Sleep: ${(p.r / 1.5).toFixed(1)}h`;
            }
          }
        },
        legend: { display: false }
      }
    }
  });
}

window.filterStress = function (level) {
  document.querySelectorAll(".btn-group .btn").forEach(btn => {
    btn.classList.remove("active");
    if (btn.textContent.toLowerCase().includes(level === "all" ? "show all" : level)) {
      btn.classList.add("active");
    }
  });

  renderLifestyleChart(level);
};

let mlChartInstance = null;
let mlData = null;

fetch("/api/ml_predictions")
  .then(r => r.json())
  .then(data => {
    mlData = data;
    renderMLChart("study"); 
  });

function renderMLChart(sortBy) {
  const ctx = document.getElementById("mlChart").getContext("2d");

  let combined = mlData.actual.map((val, i) => ({
    actual: val,
    predicted: mlData.predicted[i],
    study: mlData.study_hours[i],
    sleep: mlData.sleep_hours[i]
  }));

  if (sortBy === "study") {
    combined.sort((a, b) => a.study - b.study);
  } else if (sortBy === "sleep") {
    combined.sort((a, b) => a.sleep - b.sleep);
  }

  const labels = combined.map((_, i) => i + 1); 

  if (mlChartInstance) {
    mlChartInstance.destroy();
  }

  mlChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Actual Grades",
          data: combined.map(d => d.actual),
          type: "scatter", 
          backgroundColor: "rgba(54, 162, 235, 0.6)",
          borderColor: "rgba(54, 162, 235, 1)",
          pointRadius: 4
        },
        {
          label: "Predicted Grades",
          data: combined.map(d => d.predicted),
          type: "line", 
          borderColor: "rgba(255, 99, 132, 0.8)",
          borderWidth: 2,
          tension: 0.4,
          pointRadius: 0,
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      scales: {
        x: {
          title: { display: true, text: "Students (Sorted)" },
          display: false 
        },
        y: {
          title: { display: true, text: "Grades" },
          min: 0,
          max: 100
        }
      },
      plugins: {
        tooltip: {
          callbacks: {
            label: function (context) {
              let label = context.dataset.label || '';
              if (label) {
                label += ': ';
              }
              if (context.parsed.y !== null) {
                label += context.parsed.y.toFixed(1);
              }
              return label;
            },
            afterBody: function (context) {
              const index = context[0].dataIndex;
              const d = combined[index];
              return `Study: ${d.study}h, Sleep: ${d.sleep}h`;
            }
          }
        }
      }
    }
  });
}

window.sortMLChart = function (sortBy) {
  document.querySelectorAll(".btn-group[aria-label='ML Sort Controls'] .btn").forEach(btn => {
    btn.classList.remove("active");
    if (btn.textContent.toLowerCase().includes(sortBy)) {
      btn.classList.add("active");
    }
  });

  renderMLChart(sortBy);
};

function predictGrade() {
  const study = document.getElementById('inputStudy').value;
  const sleep = document.getElementById('inputSleep').value;

  if (!study || !sleep) {
    alert("Please enter both Study Hours and Sleep Hours.");
    return;
  }

  if (study < 0 || study > 24 || sleep < 0 || sleep > 24) {
    alert("Please enter hours between 0 and 24.");
    return;
  }

  fetch('/api/predict_grade', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      study_hours: study,
      sleep_hours: sleep
    }),
  })
    .then(response => response.json())
    .then(data => {
      const resultDiv = document.getElementById('predictionResult');
      const gradeValue = document.getElementById('gradeValue');

      resultDiv.style.display = 'block';
      gradeValue.innerHTML = data.predicted_grade + " <span class='fs-5 text-muted'>/ 10</span>";
    })
    .catch((error) => {
      console.error('Error:', error);
      alert("An error occurred while predicting.");
    });
}