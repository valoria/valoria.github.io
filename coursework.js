'use strict';

// Each score is a saved one-versus-rest silhouette value. Keep both
// pooling methods on the same scale. No model runs in the browser.
(() => {
  const list = document.querySelector('.score-list');
  const buttons = document.querySelectorAll('[data-pool]');
  function plotScores(mode) {
    const label = mode === 'mean' ? 'Mean pooling' : 'Max pooling';
    list.setAttribute('aria-label', label + ' scores');
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.pool === mode));
    for (const row of list.children) {
      const score = Number(row.dataset[mode]);
      const bar = row.querySelector('i');
      bar.style.width = Math.abs(score) / .16 * 100 + '%';
      bar.style.left = (50 + Math.min(score, 0) / .16 * 100) + '%';
      row.querySelector('.number').textContent = (score < 0 ? '−' : '+') + Math.abs(score).toFixed(3);
    }
    document.querySelector('#score-takeaway').textContent = mode === 'mean'
      ? 'With mean pooling, three of six scores were positive. The highest was +0.065 for AGC kinase.'
      : 'With max pooling, five of six scores were positive. The largest increase was for tyrosine kinase, up 0.066.';
  }
  for (const button of buttons) button.addEventListener('click', () => plotScores(button.dataset.pool));
  plotScores('mean');

  // Counts of proteins grouped by degree in the submitted edge list.
  const chart = document.querySelector('[data-counts]');
  const counts = chart.dataset.counts.split(',').map(Number);
  const slider = chart.querySelector('input');
  const histogram = chart.querySelector('.histogram');
  const total = counts.reduce((a,b) => a + b, 0);
  counts.forEach((n, i) => {
    const column = document.createElement('div');
    column.style.setProperty('--bar-height', 100 * n / Math.max(...counts) + '%');
    column.dataset.degree = i + 1;
    column.dataset.count = n;
    histogram.append(column);
  });
  function selectDegree() {
    const min = slider.valueAsNumber;
    const n = counts.slice(min - 1).reduce((a,b) => a + b, 0);
    for (const bar of histogram.children) bar.classList.toggle('included', Number(bar.dataset.degree) >= min);
    chart.querySelector('#cutoff').textContent = min;
    chart.querySelector('output').textContent = n + ' of ' + total + ' proteins with at least ' + min + (min === 1 ? ' connection' : ' connections');
  }
  slider.addEventListener('input', selectDegree);
  selectDegree();
})();
