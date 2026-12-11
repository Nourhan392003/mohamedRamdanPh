/* إعادة رسم التاب النشط — بتتحقن من main.js عشان نتفادى الاستيراد الدائري */
let renderActive = () => {};

export function setRefresh(fn) {
  renderActive = fn;
}

export function refresh() {
  renderActive();
}
