"use strict";

document.addEventListener("DOMContentLoaded", function () {
  var emptyState = document.getElementById("emptyState");
  var resultsContent = document.getElementById("resultsContent");
  var saved;
  try {
    saved = JSON.parse(sessionStorage.getItem("briefReadyAnalysis") || "null");
  } catch (error) {
    saved = null;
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
      var candidate = item.text || item.question || item.questionText || item.description || item.name || item.requirement || item.term || item.title;
      if (typeof candidate === "string") return candidate;
    }
    return "";
  }

  function addTextList(listId, emptyId, countId, values) {
    var list = document.getElementById(listId);
    var entries = asArray(values).map(itemText).filter(function (text) { return text.trim().length > 0; });
    document.getElementById(countId).textContent = String(entries.length);
    entries.forEach(function (text) {
      var item = document.createElement("li");
      item.textContent = text;
      list.appendChild(item);
    });
    if (!entries.length) document.getElementById(emptyId).classList.remove("d-none");
  }

  addTextList("confirmedList", "confirmedEmpty", "confirmedCount", data.confirmed);
  addTextList("unclearList", "unclearEmpty", "unclearCount", data.unclear);
  addTextList("missingList", "missingEmpty", "missingCount", data.missing);
  addTextList("vagueList", "vagueEmpty", "vagueCount", data.vagueTerms);

  var briefFields = [
    { key: "projectTitle", label: "Project title", full: true, rows: 1 },
    { key: "projectOverview", label: "Project overview", full: true, rows: 3 },
    { key: "projectObjectives", label: "Project objectives", full: false, rows: 3 },
    { key: "targetUsers", label: "Target users", full: false, rows: 2 },
    { key: "functionalRequirements", label: "Functional requirements", full: false, rows: 3 },
    { key: "nonFunctionalRequirements", label: "Non-functional requirements", full: false, rows: 3 },
    { key: "deliverables", label: "Deliverables", full: false, rows: 3 },
    { key: "timeline", label: "Timeline", full: false, rows: 2 },
    { key: "dependencies", label: "Dependencies", full: false, rows: 2 },
    { key: "acceptanceCriteria", label: "Acceptance criteria", full: true, rows: 3 }
  ];

  var projectBrief = data.projectBrief && typeof data.projectBrief === "object" ? data.projectBrief : {};
  function fieldValue(key) {
    var aliases = {
      projectTitle: ["title", "name"],
      projectOverview: ["overview", "summary", "description"],
      projectObjectives: ["objectives", "goals"],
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

  var briefContainer = document.getElementById("briefFields");
  briefFields.forEach(function (field) {
    var wrapper = document.createElement("div");
    wrapper.className = "brief-field" + (field.full ? " full-width" : "");
    var label = document.createElement("label");
    var input = document.createElement("textarea");
    var id = "brief-" + field.key;
    label.htmlFor = id;
    label.textContent = field.label;
    input.id = id;
    input.className = "brief-field-input";
    input.rows = field.rows;
    input.value = fieldValue(field.key);
    wrapper.appendChild(label);
    wrapper.appendChild(input);
    briefContainer.appendChild(wrapper);
  });

  var deliverables = asArray(data.deliverables).map(function (item) {
    if (typeof item === "string") return { text: item, done: false };
    return {
      text: itemText(item),
      done: Boolean(item && typeof item === "object" && (item.completed === true || item.done === true))
    };
  }).filter(function (item) { return item.text.trim().length > 0; });
  var deliverablesList = document.getElementById("deliverablesList");
  deliverables.forEach(function (deliverable, index) {
    var li = document.createElement("li");
    li.className = "deliverable-item";
    var checkbox = document.createElement("input");
    var label = document.createElement("label");
    checkbox.type = "checkbox";
    checkbox.id = "deliverable-" + index;
    checkbox.checked = deliverable.done;
    label.htmlFor = checkbox.id;
    label.textContent = deliverable.text;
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
    if (typeof question === "string") return { text: question, priority: "Medium" };
    var priority = question && typeof question.priority === "string" ? question.priority : "Medium";
    var normalized = priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase();
    return { text: itemText(question), priority: ["High", "Medium", "Low"].indexOf(normalized) >= 0 ? normalized : "Medium" };
  }).filter(function (question) { return question.text.trim().length > 0; });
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
      textarea.className = "question-input";
      textarea.rows = 2;
      textarea.value = question.text;
      textarea.setAttribute("aria-label", priority + " priority clarification question " + (index + 1));
      wrapper.appendChild(textarea);
      column.appendChild(wrapper);
    });
    groupContainer.appendChild(column);
  });
  if (!questions.length) document.getElementById("questionsEmpty").classList.remove("d-none");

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
    function listText(values) {
      var items = asArray(values).map(itemText).filter(Boolean);
      return items.length ? items.map(function (text) { return "- " + text; }).join("\n") : "- None returned";
    }
    var checks = Array.prototype.slice.call(deliverablesList.querySelectorAll(".deliverable-item")).map(function (item) {
      var box = item.querySelector("input");
      return (box.checked ? "[x] " : "[ ] ") + item.querySelector("label").textContent;
    });
    return [
      "ORIGINAL REQUEST\n" + saved.requestText,
      "CONFIRMED REQUIREMENTS\n" + listText(data.confirmed),
      "UNCLEAR REQUIREMENTS\n" + listText(data.unclear),
      "MISSING REQUIREMENTS\n" + listText(data.missing),
      "VAGUE TERMS\n" + listText(data.vagueTerms),
      "PROJECT BRIEF\n" + getBriefText(),
      "DELIVERABLES CHECKLIST\n" + (checks.length ? checks.join("\n") : "- None returned"),
      "CLARIFICATION QUESTIONS\n" + (getQuestionsText() || "- None returned")
    ].join("\n\n");
  }

  var toastTimer;
  function copyText(text, label) {
    var toast = document.getElementById("copyToast");
    function success() {
      toast.textContent = label + " copied to clipboard.";
      toast.classList.add("visible");
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(function () { toast.classList.remove("visible"); }, 2400);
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
      else {
        toast.textContent = "Could not copy to clipboard. Please select and copy the text manually.";
        toast.classList.add("visible");
      }
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(success).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  document.getElementById("copyRequestBtn").addEventListener("click", function () { copyText(saved.requestText, "Original request"); });
  document.getElementById("copyBriefBtn").addEventListener("click", function () { copyText(getBriefText(), "Project brief"); });
  document.getElementById("copyQuestionsBtn").addEventListener("click", function () {
    var text = getQuestionsText();
    if (text) copyText(text, "Clarification questions");
    else {
      var toast = document.getElementById("copyToast");
      toast.textContent = "There are no clarification questions to copy.";
      toast.classList.add("visible");
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(function () { toast.classList.remove("visible"); }, 2400);
    }
  });
  document.getElementById("copyAnalysisBtn").addEventListener("click", function () { copyText(getAnalysisText(), "Entire analysis"); });
  document.getElementById("printBtn").addEventListener("click", function () { window.print(); });
  document.getElementById("printBriefBtn").addEventListener("click", function () { window.print(); });
});
