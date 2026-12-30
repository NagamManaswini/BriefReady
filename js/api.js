"use strict";

window.BriefReadyAPI = (function () {
  var API_URL = "http://localhost:5000/api/analyze";
  var API_TIMEOUT_MS = 30000;

  function isTimeout(error, controller) {
    return controller.signal.aborted || (error && error.name === "AbortError");
  }

  async function analyzeRequest(requestText) {
    var controller = new AbortController();
    var timeoutId = window.setTimeout(function () {
      controller.abort();
    }, API_TIMEOUT_MS);
    try {
      var response;
      try {
        response = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestText: requestText }),
          signal: controller.signal
        });
      } catch (error) {
        if (isTimeout(error, controller)) {
          throw new Error("The BriefReady service took too long to respond. Please try again.");
        }
        throw new Error("We couldn’t connect to the BriefReady service. Please make sure the API is running and try again.");
      }

      var payload;
      try {
        payload = await response.json();
      } catch (error) {
        if (isTimeout(error, controller)) {
          throw new Error("The BriefReady service took too long to respond. Please try again.");
        }
        if (!response.ok) {
          throw new Error("The BriefReady service returned an error (HTTP " + response.status + "). Please try again.");
        }
        throw new Error("The BriefReady service returned an unreadable response. Please try again.");
      }

      if (!response.ok) {
        var message = payload && typeof payload.message === "string"
          ? payload.message
          : "The request could not be analysed (HTTP " + response.status + ").";
        throw new Error(message);
      }
      var data = payload && payload.data;
      var validData = data
        && typeof data === "object"
        && !Array.isArray(data)
        && Array.isArray(data.confirmed)
        && Array.isArray(data.unclear)
        && Array.isArray(data.missing)
        && Array.isArray(data.vagueTerms)
        && data.projectBrief
        && typeof data.projectBrief === "object"
        && !Array.isArray(data.projectBrief)
        && Array.isArray(data.deliverables)
        && Array.isArray(data.questions);
      if (!payload || payload.success !== true || !validData) {
        throw new Error("The BriefReady service returned an unexpected response. Please try again.");
      }
      return data;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  return { analyzeRequest: analyzeRequest };
}());
