(() => {
  const panel = document.querySelector('#work-in-progress');
  const select = panel.querySelector('select');
  const rows = panel.querySelectorAll('.replay-run');
  const status = panel.querySelector('.replay-status');
  fetch('agent-replay/booking.json')
    .then(response => {
      if (!response.ok) throw new Error('Example unavailable');
      return response.json();
    })
    .then(cases => {
      function compareRuns() {
        const { runs } = cases.find(example => example.fault === select.value);
        runs.forEach((run, index) => {
          const row = rows[index];
          const count = run.outcome.appointments;
          const review = run.outcome.decision === 'Human review';
          row.dataset.state = run.failures.length ? 'failed' : review ? 'review' : 'ok';
          row.querySelector('strong').textContent = review ? 'Pending review' :
            count + (count === 1 ? ' booking' : ' bookings');
          const steps = run.steps.slice(0, -1).map(step => {
            const item = document.createElement('li');
            item.textContent = step.result;
            item.title = step.operation;
            return item;
          });
          row.querySelector('ol').replaceChildren(...steps);
        });
        status.textContent = {
          none: 'Both policies get a confirmation on the first try.',
          before_write: 'The calendar is empty. Both policies retry and book once.',
          after_write: 'The first write succeeded. Checking the calendar prevents a duplicate.',
          lookup_unavailable: 'The first write succeeded. When the lookup fails, the second policy asks a person to verify it.'
        }[select.value];
      }
      select.addEventListener('change', compareRuns);
      compareRuns();
      select.disabled = false;
    })
    .catch(() => { select.closest('label').hidden = true; });
})();
