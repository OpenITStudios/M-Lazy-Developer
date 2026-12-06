(() => {
  "use strict";
  const root = document.querySelector(".document-main");
  if (!root) return;
  const groups = [...root.querySelectorAll("[data-technical-filter]")];
  const instances = [...root.querySelectorAll("[data-spatial-instance]")];
  const disclosures = [...root.querySelectorAll("details[data-technical-disclosure]")];
  const controls = [...root.querySelectorAll("[data-technical-controls]")];

  function filter(group) {
    const selectors = [...group.querySelectorAll("select[data-filter-column]")];
    let count = 0;
    for (const row of group.querySelectorAll("tbody > tr")) {
      const matches = selectors.every(select => {
        const cell = row.cells[Number(select.dataset.filterColumn)];
        return !select.value || cell?.querySelector("[data-en]")?.dataset.en === select.value;
      });
      row.hidden = !matches;
      if (matches) count++;
    }
    group.querySelector("[data-filter-empty]").hidden = count !== 0;
  }

  function showInstance(group) {
    const index = Number(group.querySelector("select[data-instance-select]").value);
    for (const cell of group.querySelectorAll("[data-coordinate-values]")) {
      const values = JSON.parse(cell.dataset.coordinateValues);
      const value = values[index];
      cell.dataset.en = value;
      cell.textContent = value;
    }
  }

  for (const group of groups) {
    group.addEventListener("change", () => filter(group));
    filter(group);
  }
  for (const group of instances) {
    group.addEventListener("change", () => showInstance(group));
    showInstance(group);
  }
  for (const node of controls) node.hidden = false;
  for (const node of disclosures) node.open = false;

  // Print the full reference specification, not the reader's temporary view.
  const selects = [...root.querySelectorAll("select[data-filter-column],select[data-instance-select]")];
  let printState = null;
  window.addEventListener("beforeprint", () => {
    if (printState !== null) return;
    printState = {
      selections: selects.map(node => node.value),
      opened: disclosures.map(node => node.open),
    };
    for (const node of selects) node.selectedIndex = 0;
    for (const group of groups) filter(group);
    for (const group of instances) showInstance(group);
    for (const node of disclosures) node.open = true;
    for (const node of controls) node.hidden = true;
  });
  window.addEventListener("afterprint", () => {
    if (printState === null) return;
    selects.forEach((node, index) => { node.value = printState.selections[index]; });
    disclosures.forEach((node, index) => { node.open = printState.opened[index]; });
    for (const group of groups) filter(group);
    for (const group of instances) showInstance(group);
    for (const node of controls) node.hidden = false;
    printState = null;
  });
})();
