(function () {
  // ---------- GLOBAL SETTINGS ----------
  const LAMBDA = 3;               // Poisson rate
  const N_POINTS = 500;           // number of interarrivals to simulate
  const K_ARRIVAL = 6;            // k-th arrival to plot

  let interChart, arrivalChart, regChart;
  let currentData = { x: [], y: [] };

  // ---------- UTILS ----------
  function expRandom(lambda) {
    return -Math.log(Math.random()) / lambda;
  }

  function mean(arr) {
    return arr.reduce((a, b) => a + b, 0) / arr.length;
  }

  function computeHistogram(data, bins = 20) {
    if (!data.length) return { centers: [], densities: [] };
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1e-9;
    const binWidth = range / bins;
    const counts = new Array(bins).fill(0);
    data.forEach(v => {
      let idx = Math.floor((v - min) / binWidth);
      if (idx === bins) idx = bins - 1;
      counts[idx]++;
    });
    const total = data.length;
    const densities = counts.map(c => c / (total * binWidth));
    const centers = [];
    for (let i = 0; i < bins; i++) {
      centers.push(min + (i + 0.5) * binWidth);
    }
    return { centers, densities, binWidth };
  }

  // ---------- POISSON SIMULATION ----------
  function generatePoissonProcess() {
    const interarrivals = [];
    for (let i = 0; i < N_POINTS; i++) {
      interarrivals.push(expRandom(LAMBDA));
    }
    return { interarrivals };
  }

  function drawInterarrivalChart(interarrivals) {
    const ctx = document.getElementById('interarrivalChart').getContext('2d');
    const { centers, densities } = computeHistogram(interarrivals, 22);

    const maxX = Math.max(...interarrivals) * 1.1;
    const theoreticalX = [];
    const theoreticalY = [];
    for (let i = 0; i <= 100; i++) {
      const x = (i / 100) * maxX;
      theoreticalX.push(x);
      theoreticalY.push(LAMBDA * Math.exp(-LAMBDA * x));
    }

    document.getElementById('empMeanInter').innerText = mean(interarrivals).toFixed(4);

    if (interChart) interChart.destroy();
    interChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: centers.map(c => c.toFixed(2)),
        datasets: [
          {
            label: 'Empirical density',
            data: densities,
            backgroundColor: 'rgba(26, 42, 79, 0.55)',
            borderColor: '#1a2a4f',
            borderWidth: 1,
            order: 2
          },
          {
            label: 'Theoretical Exp(λ) pdf',
            data: theoreticalX.map((x, i) => ({ x: x, y: theoreticalY[i] })),
            type: 'line',
            borderColor: '#e07c3c',
            backgroundColor: 'transparent',
            borderWidth: 2.5,
            pointRadius: 0,
            tension: 0.1,
            order: 1,
            parsing: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { title: { display: true, text: 'interarrival time' }, grid: { color: '#e9eef5' } },
          y: { title: { display: true, text: 'density' }, beginAtZero: true, grid: { color: '#e9eef5' } }
        }
      }
    });
  }

  function drawArrivalChart() {
    const k = K_ARRIVAL;
    const K_SAMPLES = 2000;
    const kthArrivals = [];
    for (let s = 0; s < K_SAMPLES; s++) {
      let sum = 0;
      for (let j = 0; j < k; j++) sum += expRandom(LAMBDA);
      kthArrivals.push(sum);
    }

    const { centers, densities } = computeHistogram(kthArrivals, 22);

    const maxX = Math.max(...kthArrivals) * 1.1;
    const theoreticalX = [];
    const theoreticalY = [];
    const factorial = (n) => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; };
    const coef = Math.pow(LAMBDA, k) / factorial(k - 1);
    for (let i = 0; i <= 100; i++) {
      const x = (i / 100) * maxX;
      theoreticalX.push(x);
      theoreticalY.push(coef * Math.pow(x, k - 1) * Math.exp(-LAMBDA * x));
    }

    document.getElementById('empMeanArrival').innerText = mean(kthArrivals).toFixed(4);
    document.getElementById('theoMeanArrival').innerText = (k / LAMBDA).toFixed(4);

    const ctx = document.getElementById('arrivalChart').getContext('2d');
    if (arrivalChart) arrivalChart.destroy();
    arrivalChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: centers.map(c => c.toFixed(2)),
        datasets: [
          {
            label: 'Empirical density',
            data: densities,
            backgroundColor: 'rgba(43, 87, 151, 0.55)',
            borderColor: '#2b5797',
            borderWidth: 1,
            order: 2
          },
          {
            label: `Theoretical Gamma(${k}, λ) pdf`,
            data: theoreticalX.map((x, i) => ({ x: x, y: theoreticalY[i] })),
            type: 'line',
            borderColor: '#e07c3c',
            backgroundColor: 'transparent',
            borderWidth: 2.5,
            pointRadius: 0,
            tension: 0.1,
            order: 1,
            parsing: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { title: { display: true, text: `t_${k} (arrival time)` }, grid: { color: '#e9eef5' } },
          y: { title: { display: true, text: 'density' }, beginAtZero: true, grid: { color: '#e9eef5' } }
        }
      }
    });
  }

  function updatePoisson() {
    const { interarrivals } = generatePoissonProcess();
    drawInterarrivalChart(interarrivals);
    drawArrivalChart();
  }

  // ---------- REGRESSION ----------
  function generateRegressionData(n = 40) {
    const x = [];
    const y = [];
    for (let i = 0; i < n; i++) {
      const xi = -2 + 4 * Math.random();
      const yi = 0.8 * xi * xi - 0.5 * xi + 1.2 + (Math.random() - 0.5) * 1.2;
      x.push(xi);
      y.push(yi);
    }
    return { x, y };
  }

  function fitParabola(x, y) {
    const n = x.length;
    let sum_x4 = 0, sum_x3 = 0, sum_x2 = 0, sum_x1 = 0, sum_y = 0;
    let sum_x2y = 0, sum_xy = 0;
    for (let i = 0; i < n; i++) {
      const xi = x[i], yi = y[i];
      const x2 = xi * xi, x3 = x2 * xi, x4 = x3 * xi;
      sum_x4 += x4;
      sum_x3 += x3;
      sum_x2 += x2;
      sum_x1 += xi;
      sum_y += yi;
      sum_x2y += x2 * yi;
      sum_xy += xi * yi;
    }
    const M = [
      [sum_x4, sum_x3, sum_x2],
      [sum_x3, sum_x2, sum_x1],
      [sum_x2, sum_x1, n]
    ];
    const rhs = [sum_x2y, sum_xy, sum_y];

    for (let i = 0; i < 3; i++) {
      let pivot = i;
      for (let j = i + 1; j < 3; j++) {
        if (Math.abs(M[j][i]) > Math.abs(M[pivot][i])) pivot = j;
      }
      if (Math.abs(M[pivot][i]) < 1e-12) return { a: 0, b: 0, c: mean(y) };
      [M[i], M[pivot]] = [M[pivot], M[i]];
      [rhs[i], rhs[pivot]] = [rhs[pivot], rhs[i]];
      for (let j = i + 1; j < 3; j++) {
        const factor = M[j][i] / M[i][i];
        for (let k = i; k < 3; k++) M[j][k] -= factor * M[i][k];
        rhs[j] -= factor * rhs[i];
      }
    }
    const sol = [0, 0, 0];
    for (let i = 2; i >= 0; i--) {
      let sum = rhs[i];
      for (let j = i + 1; j < 3; j++) sum -= M[i][j] * sol[j];
      sol[i] = sum / M[i][i];
    }
    return { a: sol[0], b: sol[1], c: sol[2] };
  }

  function fitLinear(x, y) {
    const n = x.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    for (let i = 0; i < n; i++) {
      sumX += x[i];
      sumY += y[i];
      sumXY += x[i] * y[i];
      sumX2 += x[i] * x[i];
    }
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    return { slope, intercept };
  }

  function computeR2(y, yPred) {
    const yMean = mean(y);
    let ssRes = 0, ssTot = 0;
    for (let i = 0; i < y.length; i++) {
      ssRes += (y[i] - yPred[i]) ** 2;
      ssTot += (y[i] - yMean) ** 2;
    }
    return 1 - ssRes / ssTot;
  }

  function pearsonR2(x, y) {
    const n = x.length;
    const mx = mean(x), my = mean(y);
    let cov = 0, varX = 0, varY = 0;
    for (let i = 0; i < n; i++) {
      const dx = x[i] - mx, dy = y[i] - my;
      cov += dx * dy;
      varX += dx * dx;
      varY += dy * dy;
    }
    const r = cov / Math.sqrt(varX * varY);
    return r * r;
  }

  function updateRegressionChart() {
    const { x, y } = currentData;

    const { a, b, c } = fitParabola(x, y);
    const yPredParabola = x.map(xi => a * xi * xi + b * xi + c);
    const r2Parabola = computeR2(y, yPredParabola);

    const { slope, intercept } = fitLinear(x, y);
    const yPredLinear = x.map(xi => slope * xi + intercept);
    const r2Linear = computeR2(y, yPredLinear);

    const pearson = pearsonR2(x, y);

    document.getElementById('r2Parabola').innerText = r2Parabola.toFixed(5);
    document.getElementById('r2Linear').innerText = r2Linear.toFixed(5);
    document.getElementById('pearsonR2').innerText = pearson.toFixed(5);

    const xSorted = [...x].sort((a, b) => a - b);
    const minX = xSorted[0] - 0.2;
    const maxX = xSorted[xSorted.length - 1] + 0.2;
    const curveX = [];
    const curveYParabola = [];
    const curveYLinear = [];
    for (let i = 0; i <= 100; i++) {
      const xi = minX + (i / 100) * (maxX - minX);
      curveX.push(xi);
      curveYParabola.push(a * xi * xi + b * xi + c);
      curveYLinear.push(slope * xi + intercept);
    }

    const scatterData = x.map((xi, idx) => ({ x: xi, y: y[idx] }));

    const ctx = document.getElementById('regressionChart').getContext('2d');
    if (regChart) regChart.destroy();
    regChart = new Chart(ctx, {
      type: 'scatter',
      data: {
        datasets: [
          {
            label: 'Data',
            data: scatterData,
            backgroundColor: '#1a2a4f',
            pointRadius: 4,
            order: 3
          },
          {
            label: 'Parabola fit',
            data: curveX.map((xi, i) => ({ x: xi, y: curveYParabola[i] })),
            type: 'line',
            borderColor: '#e07c3c',
            backgroundColor: 'transparent',
            borderWidth: 2.5,
            pointRadius: 0,
            tension: 0.1,
            order: 1,
            parsing: false
          },
          {
            label: 'Linear fit',
            data: curveX.map((xi, i) => ({ x: xi, y: curveYLinear[i] })),
            type: 'line',
            borderColor: '#2b5797',
            backgroundColor: 'transparent',
            borderWidth: 2,
            borderDash: [6, 4],
            pointRadius: 0,
            tension: 0.1,
            order: 2,
            parsing: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: true, position: 'top' }
        },
        scales: {
          x: { title: { display: true, text: 'x' }, grid: { color: '#e9eef5' } },
          y: { title: { display: true, text: 'y' }, grid: { color: '#e9eef5' } }
        }
      }
    });
  }

  // ---------- INIT ----------
  function init() {
    // Initialize Poisson charts
    updatePoisson();

    // Initialize regression chart
    currentData = generateRegressionData();
    updateRegressionChart();

    // Event listeners
    document.getElementById('simulateBtn').addEventListener('click', updatePoisson);
    document.getElementById('resetBtn').addEventListener('click', () => {
      updatePoisson();
      currentData = generateRegressionData();
      updateRegressionChart();
    });
    document.getElementById('newDataBtn').addEventListener('click', () => {
      currentData = generateRegressionData();
      updateRegressionChart();
    });
  }

  window.addEventListener('DOMContentLoaded', init);
})();