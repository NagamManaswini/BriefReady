"use strict";

window.BriefReadyAPI = (function () {
  var DEFAULT_API_BASE = "http://localhost:3000/api";
  var PROD_API_BASE = "https://backend-rouge-eight-35.vercel.app/api";


  var API_BASE_URL = (function resolveApiBase() {
    if (!window.location) return DEFAULT_API_BASE;
    var protocol = window.location.protocol;
    var hostname = window.location.hostname;
    var port = window.location.port;

    if (protocol === "file:") {
      return DEFAULT_API_BASE;
    }

    // Separate local static server (e.g. Live Server on :5500) -> local backend on :3000
    var isLocalHost = hostname === "localhost" || hostname === "127.0.0.1";
    if (isLocalHost && port && port !== "3000") {
      return DEFAULT_API_BASE;
    }

    // GitHub Pages -> Vercel backend
    if (hostname.endsWith("github.io")) {
      return PROD_API_BASE;
    }

    // Deployed on Vercel or served directly from Express (:3000)
    return window.location.origin + "/api";
  }());

  var API_TIMEOUT_MS = 30000;

  function isTimeout(error, controller) {
    return controller.signal.aborted || (error && error.name === "AbortError");
  }

  function isValidAnalysisData(data) {
    return data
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
  }

  async function requestJSON(path, options) {
    var controller = new AbortController();
    var timeoutId = window.setTimeout(function () {
      controller.abort();
    }, API_TIMEOUT_MS);

    try {
      var fetchOptions = Object.assign({
        headers: { "Content-Type": "application/json" },
        signal: controller.signal
      }, options || {});

      var response;
      try {
        response = await fetch(API_BASE_URL + path, fetchOptions);
      } catch (error) {
        if (isTimeout(error, controller)) {
          throw new Error("The BriefReady service took too long to respond. Please try again.");
        }
        throw new Error("We couldn’t connect to the BriefReady service at " + API_BASE_URL + ". Please make sure the backend server is running and try again.");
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
        var message = payload && typeof payload.error === "string"
          ? payload.error
          : payload && typeof payload.message === "string"
            ? payload.message
            : "The request could not be completed (HTTP " + response.status + ").";
        throw new Error(message);
      }

      if (!payload || payload.success !== true) {
        throw new Error("The BriefReady service returned an unexpected response. Please try again.");
      }

      return payload;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  async function analyzeRequest(requestText) {
    var payload = await requestJSON("/analyze", {
      method: "POST",
      body: JSON.stringify({ requestText: requestText })
    });
    if (!isValidAnalysisData(payload.data)) {
      throw new Error("The BriefReady service returned an unexpected analysis format. Please try again.");
    }
    return payload.data;
  }

  async function saveBrief(briefPayload) {
    var payload = await requestJSON("/briefs", {
      method: "POST",
      body: JSON.stringify(briefPayload)
    });
    return payload.data;
  }

  async function updateBrief(id, briefPayload) {
    var payload = await requestJSON("/briefs/" + encodeURIComponent(id), {
      method: "PUT",
      body: JSON.stringify(briefPayload)
    });
    return payload.data;
  }

  async function getBriefs() {
    var payload = await requestJSON("/briefs", { method: "GET" });
    return payload.data;
  }

  async function getBriefById(id) {
    var payload = await requestJSON("/briefs/" + encodeURIComponent(id), { method: "GET" });
    return payload.data;
  }

  async function deleteBrief(id) {
    return requestJSON("/briefs/" + encodeURIComponent(id), { method: "DELETE" });
  }

  async function checkHealth() {
    return requestJSON("/health", { method: "GET" });
  }

  return {
    API_BASE_URL: API_BASE_URL,
    analyzeRequest: analyzeRequest,
    saveBrief: saveBrief,
    updateBrief: updateBrief,
    getBriefs: getBriefs,
    getBriefById: getBriefById,
    deleteBrief: deleteBrief,
    checkHealth: checkHealth
  };
}());
