"use strict";

document.addEventListener("DOMContentLoaded", function () {
  var year = document.getElementById("currentYear");
  if (year) year.textContent = String(new Date().getFullYear());
});
