"use strict";

document.addEventListener("DOMContentLoaded", async function () {
  var emptyState = document.getElementById("emptyState");
  var resultsContent = document.getElementById("resultsContent");
  var toastTimer;

  function showToast(message) {
    var toast = document.getElementById("copyToast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("visible");
    }, 2600);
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

  var saved = null;
  var savedBriefId = null;
  var params = new URLSearchParams(window.location.search);
  var requestedId = params.get("id");

  if (requestedId && window.BriefReadyAPI && typeof window.BriefReadyAPI.getBriefById === "function") {
    try {
      var remoteBrief = await window.BriefReadyAPI.getBriefById(requestedId);
      if (remoteBrief && typeof remoteBrief.requestText === "string") {
        savedBriefId = remoteBrief._id || requestedId;
        saved = {
          id: savedBriefId,
          requestText: remoteBrief.requestText,
          data: {
            confirmed: remoteBrief.confirmed || [],
            unclear: remoteBrief.unclear || [],
            missing: remoteBrief.missing || [],
            vagueTerms: remoteBrief.vagueTerms || [],
            projectBrief: remoteBrief.projectBrief || {},
            deliverables: remoteBrief.deliverables || [],
            questions: remoteBrief.questions || []
          }
        };
        sessionStorage.setItem("briefReadyAnalysis", JSON.stringify(saved));
      }
    } catch (error) {
      showToast(error.message || "Could not load saved brief.");
    }
  }

  if (!saved) {
    try {
      saved = JSON.parse(sessionStorage.getItem("briefReadyAnalysis") || "null");
      if (saved && typeof saved.id === "string") {
        savedBriefId = saved.id;
      }
    } catch (error) {
      saved = null;
    }
  }

  if (!saved || typeof saved.requestText !== "string" || !saved.requestText.trim() || !isValidAnalysisData(saved.data)) {
    emptyState.classList.remove("d-none");
    return;
  }

  resultsContent.classList.remove("d-none");
  var data = saved.data;
  document.getElementById("originalRequest").textContent = saved.requestText;

  function asArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function itemText(item) {
    if (typeof item === "string" || typeof item === "number") return String(item);
    if (item && typeof item === "object") {
      var candidate = item.text
        || item.task
        || item.field
        || item.phrase
        || item.question
        || item.questionText
        || item.description
        || item.name
        || item.requirement
        || item.term
        || item.title;
      if (typeof candidate === "string") return candidate;
    }
    return "";
  }

  function formatInsightText(item, kind) {
    if (typeof item === "string" || typeof item === "number") return String(item);
    if (!item || typeof item !== "object") return "";
    if (kind === "confirmed" && item.text) {
      return item.evidence ? item.text + ' (evidence: "' + item.evidence + '")' : item.text;
    }
    if (kind === "unclear" && item.text) {
      return item.reason ? item.text + " — " + item.reason : item.text;
    }
    if (kind === "missing" && item.field) {
      return item.value ? item.field + " — " + item.value : item.field;
    }
    if (kind === "vague" && item.phrase) {
      var parts = ['"' + item.phrase + '"'];
      if (item.explanation) parts.push(item.explanation);
      if (item.suggestion) parts.push("Suggestion: " + item.suggestion);
      return parts.join(" — ");
    }
    return itemText(item);
  }

  function addTextList(listId, emptyId, countId, values, kind) {
    var list = document.getElementById(listId);
    var entries = asArray(values)
      .map(function (entry) { return formatInsightText(entry, kind); })
      .filter(function (text) { return text.trim().length > 0; });
    document.getElementById(countId).textContent = String(entries.length);
    entries.forEach(function (text) {
      var item = document.createElement("li");
      item.textContent = text;
      list.appendChild(item);
    });
    if (!entries.length) document.getElementById(emptyId).classList.remove("d-none");
  }

  addTextList("confirmedList", "confirmedEmpty", "confirmedCount", data.confirmed, "confirmed");
  addTextList("unclearList", "unclearEmpty", "unclearCount", data.unclear, "unclear");
  addTextList("missingList", "missingEmpty", "missingCount", data.missing, "missing");
  addTextList("vagueList", "vagueEmpty", "vagueCount", data.vagueTerms, "vague");

  var briefFields = [
    { key: "projectTitle", label: "Project title", full: true, rows: 1, isArray: false },
    { key: "overview", label: "Project overview", full: true, rows: 3, isArray: false },
    { key: "objectives", label: "Project objectives", full: false, rows: 3, isArray: true },
    { key: "targetUsers", label: "Target users", full: false, rows: 2, isArray: false },
    { key: "functionalRequirements", label: "Functional requirements", full: false, rows: 3, isArray: true },
    { key: "nonFunctionalRequirements", label: "Non-functional requirements", full: false, rows: 3, isArray: true },
    { key: "deliverables", label: "Deliverables", full: false, rows: 3, isArray: true },
    { key: "timeline", label: "Timeline", full: false, rows: 2, isArray: false },
    { key: "dependencies", label: "Dependencies", full: false, rows: 2, isArray: true },
    { key: "acceptanceCriteria", label: "Acceptance criteria", full: true, rows: 3, isArray: true }
  ];

  var projectBrief = data.projectBrief && typeof data.projectBrief === "object" ? data.projectBrief : {};
  function fieldValue(key) {
    var aliases = {
      projectTitle: ["title", "name"],
      overview: ["projectOverview", "summary", "description"],
      objectives: ["projectObjectives", "goals"],
      targetUsers: ["users", "audience", "targetAudience"],
      functionalRequirements: ["functional", "features"],
      nonFunctionalRequirements: ["nonFunctional", "qualityAttributes"],
      deliverables: ["outputs"],
      timeline: ["schedule", "timeframe"],
      dependencies: ["prerequisites"],
      acceptanceCriteria: ["criteria", "definitionOfDone"]
    };
    var value = projectBrief[key];
    if (value === undefined) {
      var accepted = [key].concat(aliases[key] || []).map(function (name) {
        return name.toLowerCase().replace(/[^a-z0-9]/g, "");
      });
      Object.keys(projectBrief).some(function (name) {
        if (accepted.indexOf(name.toLowerCase().replace(/[^a-z0-9]/g, "")) >= 0) {
          value = projectBrief[name];
          return true;
        }
        return false;
      });
    }
    if (Array.isArray(value)) {
      var joined = value.map(itemText).filter(Boolean).join("\n");
      return joined || "To be confirmed";
    }
    return typeof value === "string" || typeof value === "number"
      ? String(value).trim() || "To be confirmed"
      : "To be confirmed";
  }

  function autoResizeTextarea(textarea) {
    textarea.style.height = "auto";
    textarea.style.height = textarea.scrollHeight + "px";
  }

  function syncPrintMirror(textarea, mirror) {
    mirror.textContent = textarea.value.trim() || "To be confirmed";
  }

  var briefContainer = document.getElementById("briefFields");
  briefFields.forEach(function (field) {
    var wrapper = document.createElement("div");
    wrapper.className = "brief-field" + (field.full ? " full-width" : "");
    var label = document.createElement("label");
    var input = document.createElement("textarea");
    var printMirror = document.createElement("div");
    var id = "brief-" + field.key;
    label.htmlFor = id;
    label.textContent = field.label;
    input.id = id;
    input.className = "brief-field-input";
    input.rows = field.rows;
    input.value = fieldValue(field.key);
    printMirror.className = "print-only-value";
    syncPrintMirror(input, printMirror);
    input.addEventListener("input", function () {
      autoResizeTextarea(input);
      syncPrintMirror(input, printMirror);
    });
    wrapper.appendChild(label);
    wrapper.appendChild(input);
    wrapper.appendChild(printMirror);
    briefContainer.appendChild(wrapper);
    autoResizeTextarea(input);
  });

  var deliverables = asArray(data.deliverables).map(function (item) {
    if (typeof item === "string") return { task: item, completed: false };
    return {
      task: itemText(item),
      completed: Boolean(item && typeof item === "object" && (item.completed === true || item.done === true))
    };
  }).filter(function (item) { return item.task.trim().length > 0; });

  var deliverablesList = document.getElementById("deliverablesList");
  deliverables.forEach(function (deliverable, index) {
    var li = document.createElement("li");
    li.className = "deliverable-item";
    var checkbox = document.createElement("input");
    var label = document.createElement("label");
    checkbox.type = "checkbox";
    checkbox.id = "deliverable-" + index;
    checkbox.checked = deliverable.completed;
    label.htmlFor = checkbox.id;
    label.textContent = deliverable.task;
    checkbox.addEventListener("change", updateProgress);
    li.appendChild(checkbox);
    li.appendChild(label);
    deliverablesList.appendChild(li);
  });
  if (!deliverables.length) document.getElementById("deliverablesEmpty").classList.remove("d-none");

  function updateProgress() {
    var boxes = Array.prototype.slice.call(deliverablesList.querySelectorAll('input[type="checkbox"]'));
    var completed = boxes.filter(function (box) { return box.checked; }).length;
    var total = boxes.length;
    var percent = total ? Math.round((completed / total) * 100) : 0;
    document.getElementById("progressPercent").textContent = percent + "%";
    document.getElementById("completedCount").textContent = String(completed);
    document.getElementById("pendingCount").textContent = String(total - completed);
    document.getElementById("deliverablesProgress").style.width = percent + "%";
    document.querySelector(".progress-summary .progress").setAttribute("aria-valuenow", String(percent));
  }
  updateProgress();

  var questions = asArray(data.questions).map(function (question) {
    if (typeof question === "string") {
      return { question: question, priority: "Medium", relatedField: "General" };
    }
    var priority = question && typeof question.priority === "string" ? question.priority : "Medium";
    var normalized = priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase();
    return {
      question: itemText(question),
      priority: ["High", "Medium", "Low"].indexOf(normalized) >= 0 ? normalized : "Medium",
      relatedField: question && typeof question.relatedField === "string" && question.relatedField.trim()
        ? question.relatedField.trim()
        : "General"
    };
  }).filter(function (question) { return question.question.trim().length > 0; });

  var groupContainer = document.getElementById("questionGroups");
  ["High", "Medium", "Low"].forEach(function (priority) {
    var questionsForPriority = questions.filter(function (question) { return question.priority === priority; });
    var column = document.createElement("div");
    column.className = "priority-column priority-" + priority.toLowerCase();
    var heading = document.createElement("div");
    heading.className = "priority-heading";
    var title = document.createElement("h3");
    var badge = document.createElement("span");
    title.textContent = priority + " priority";
    badge.textContent = String(questionsForPriority.length);
    heading.appendChild(title);
    heading.appendChild(badge);
    column.appendChild(heading);
    questionsForPriority.forEach(function (question, index) {
      var wrapper = document.createElement("div");
      wrapper.className = "question-item";
      var textarea = document.createElement("textarea");
      var printMirror = document.createElement("div");
      textarea.className = "question-input";
      textarea.rows = 2;
      textarea.value = question.question;
      textarea.dataset.priority = priority.toLowerCase();
      textarea.dataset.relatedField = question.relatedField;
      textarea.setAttribute("aria-label", priority + " priority clarification question " + (index + 1));
      printMirror.className = "print-only-value";
      syncPrintMirror(textarea, printMirror);
      textarea.addEventListener("input", function () {
        autoResizeTextarea(textarea);
        syncPrintMirror(textarea, printMirror);
      });
      wrapper.appendChild(textarea);
      wrapper.appendChild(printMirror);
      column.appendChild(wrapper);
      autoResizeTextarea(textarea);
    });
    groupContainer.appendChild(column);
  });
  if (!questions.length) document.getElementById("questionsEmpty").classList.remove("d-none");

  function collectBriefObject() {
    var result = {};
    briefFields.forEach(function (field) {
      var raw = document.getElementById("brief-" + field.key).value.trim();
      if (field.isArray) {
        if (!raw || raw.toLowerCase() === "to be confirmed") {
          result[field.key] = [];
        } else {
          result[field.key] = raw.split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean);
        }
      } else {
        result[field.key] = raw || (field.key === "targetUsers" || field.key === "timeline" ? "To be confirmed" : "");
      }
    });
    return result;
  }

  function collectDeliverables() {
    return Array.prototype.slice.call(deliverablesList.querySelectorAll(".deliverable-item")).map(function (item) {
      return {
        task: item.querySelector("label").textContent.trim(),
        completed: item.querySelector("input").checked
      };
    }).filter(function (item) { return item.task.length > 0; });
  }

  function collectQuestions() {
    return Array.prototype.slice.call(groupContainer.querySelectorAll(".question-input")).map(function (input) {
      return {
        question: input.value.trim(),
        priority: input.dataset.priority || "medium",
        relatedField: input.dataset.relatedField || "General"
      };
    }).filter(function (item) { return item.question.length > 0; });
  }

  function getBriefText() {
    return briefFields.map(function (field) {
      var value = document.getElementById("brief-" + field.key).value.trim();
      return field.label.toUpperCase() + "\n" + (value || "To be confirmed");
    }).join("\n\n");
  }

  function getQuestionsText() {
    var blocks = [];
    ["High", "Medium", "Low"].forEach(function (priority) {
      var items = Array.prototype.slice.call(groupContainer.querySelectorAll(".priority-" + priority.toLowerCase() + " .question-input"));
      if (items.length) blocks.push(priority.toUpperCase() + " PRIORITY\n" + items.map(function (input) { return "- " + input.value.trim(); }).join("\n"));
    });
    return blocks.join("\n\n");
  }

  function getAnalysisText() {
    function listText(values, kind) {
      var items = asArray(values).map(function (entry) { return formatInsightText(entry, kind); }).filter(Boolean);
      return items.length ? items.map(function (text) { return "- " + text; }).join("\n") : "- None returned";
    }
    var checks = collectDeliverables().map(function (item) {
      return (item.completed ? "[x] " : "[ ] ") + item.task;
    });
    return [
      "ORIGINAL REQUEST\n" + saved.requestText,
      "CONFIRMED REQUIREMENTS\n" + listText(data.confirmed, "confirmed"),
      "UNCLEAR REQUIREMENTS\n" + listText(data.unclear, "unclear"),
      "MISSING REQUIREMENTS\n" + listText(data.missing, "missing"),
      "VAGUE TERMS\n" + listText(data.vagueTerms, "vague"),
      "PROJECT BRIEF\n" + getBriefText(),
      "DELIVERABLES CHECKLIST\n" + (checks.length ? checks.join("\n") : "- None returned"),
      "CLARIFICATION QUESTIONS\n" + (getQuestionsText() || "- None returned")
    ].join("\n\n");
  }

  function copyText(text, label) {
    function success() {
      showToast(label + " copied to clipboard.");
    }
    function fallbackCopy() {
      var temporary = document.createElement("textarea");
      temporary.value = text;
      temporary.setAttribute("readonly", "");
      temporary.style.position = "fixed";
      temporary.style.opacity = "0";
      document.body.appendChild(temporary);
      temporary.select();
      var copied = document.execCommand("copy");
      temporary.remove();
      if (copied) success();
      else showToast("Could not copy to clipboard. Please select and copy the text manually.");
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(success).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  var saveBriefBtn = document.getElementById("saveBriefBtn");
  function updateSaveButtonLabel() {
    if (!saveBriefBtn) return;
    saveBriefBtn.innerHTML = savedBriefId
      ? '<i class="bi bi-check2-circle me-2"></i>Update brief'
      : '<i class="bi bi-bookmark-check me-2"></i>Save brief';
  }
  if (saveBriefBtn) {
    updateSaveButtonLabel();
    saveBriefBtn.addEventListener("click", async function () {
      if (!window.BriefReadyAPI) {
        showToast("API client is unavailable.");
        return;
      }
      saveBriefBtn.disabled = true;
      var payload = {
        requestText: saved.requestText,
        confirmed: data.confirmed,
        unclear: data.unclear,
        missing: data.missing,
        vagueTerms: data.vagueTerms,
        projectBrief: collectBriefObject(),
        deliverables: collectDeliverables(),
        questions: collectQuestions()
      };
      try {
        var result = savedBriefId
          ? await window.BriefReadyAPI.updateBrief(savedBriefId, payload)
          : await window.BriefReadyAPI.saveBrief(payload);
        savedBriefId = (result && result._id) || savedBriefId;
        sessionStorage.setItem("briefReadyAnalysis", JSON.stringify({
          id: savedBriefId,
          requestText: saved.requestText,
          data: {
            confirmed: payload.confirmed,
            unclear: payload.unclear,
            missing: payload.missing,
            vagueTerms: payload.vagueTerms,
            projectBrief: payload.projectBrief,
            deliverables: payload.deliverables,
            questions: payload.questions
          }
        }));
        if (savedBriefId && window.history && window.history.replaceState) {
          window.history.replaceState(null, "", "results.html?id=" + encodeURIComponent(savedBriefId));
        }
        updateSaveButtonLabel();
        showToast("Brief saved to database.");
      } catch (error) {
        showToast(error.message || "Could not save brief. Please try again.");
      } finally {
        saveBriefBtn.disabled = false;
      }
    });
  }

  document.getElementById("copyRequestBtn").addEventListener("click", function () { copyText(saved.requestText, "Original request"); });
  document.getElementById("copyBriefBtn").addEventListener("click", function () { copyText(getBriefText(), "Project brief"); });
  document.getElementById("copyQuestionsBtn").addEventListener("click", function () {
    var text = getQuestionsText();
    if (text) copyText(text, "Clarification questions");
    else showToast("There are no clarification questions to copy.");
  });
  document.getElementById("copyAnalysisBtn").addEventListener("click", function () { copyText(getAnalysisText(), "Entire analysis"); });
  document.getElementById("printBtn").addEventListener("click", function () { window.print(); });
  document.getElementById("printBriefBtn").addEventListener("click", function () { window.print(); });
});
