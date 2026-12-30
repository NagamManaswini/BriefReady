"use strict";

document.addEventListener("DOMContentLoaded", function () {
  var form = document.getElementById("analysisForm");
  var input = document.getElementById("requestText");
  var counter = document.getElementById("charCount");
  var errorMessage = document.getElementById("errorMessage");
  var analyseButton = document.getElementById("analyseBtn");
  var example = "Build a modern website quickly with product details and a contact page.";
  var maxLength = 5000;

  function updateCounter() {
    counter.textContent = input.value.length + " / " + maxLength;
  }

  function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove("d-none");
  }

  function clearError() {
    errorMessage.textContent = "";
    errorMessage.classList.add("d-none");
  }

  function setLoading(isLoading) {
    analyseButton.disabled = isLoading;
    analyseButton.setAttribute("aria-busy", String(isLoading));
    analyseButton.querySelector(".button-label").classList.toggle("d-none", isLoading);
    analyseButton.querySelector(".button-loading").classList.toggle("d-none", !isLoading);
    analyseButton.querySelector(".bi-arrow-right").classList.toggle("d-none", isLoading);
  }

  input.addEventListener("input", function () {
    updateCounter();
    if (input.value.trim()) clearError();
  });

  document.getElementById("exampleBtn").addEventListener("click", function () {
    input.value = example;
    updateCounter();
    clearError();
    input.focus();
  });

  document.getElementById("clearBtn").addEventListener("click", function () {
    input.value = "";
    updateCounter();
    clearError();
    input.focus();
  });

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (analyseButton.disabled) return;
    clearError();
    var requestText = input.value.trim();
    if (!requestText) {
      showError("Please enter a project request before analysing.");
      input.focus();
      return;
    }
    if (requestText.length < 10) {
      showError("Please add a little more detail (at least 10 characters) so the request can be analysed.");
      input.focus();
      return;
    }
    setLoading(true);
    try {
      var data = await window.BriefReadyAPI.analyzeRequest(requestText);
      sessionStorage.setItem("briefReadyAnalysis", JSON.stringify({ requestText: requestText, data: data }));
      window.location.href = "results.html";
    } catch (error) {
      showError(error.message || "Something went wrong while analysing your request. Please try again.");
    } finally {
      setLoading(false);
    }
  });

  updateCounter();
});
