(function (root) {
  "use strict";

  const definition = {"title":"Add quality issue resolution tracking","key":"quality-issue-resolution","description":"Record inspection issues, corrective actions, and resolution outcomes.","requiredFields":["inspectionId","issueType","resolutionAction","resolutionStatus"]};

  function validateRecord(record) {
    const errors = [];

    if (!record || typeof record !== "object" || Array.isArray(record)) {
      return { valid: false, errors: ["Record must be an object"] };
    }

    for (const field of definition.requiredFields) {
      if (
        record[field] === undefined ||
        record[field] === null ||
        record[field] === ""
      ) {
        errors.push(field + " is required");
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  function createRecord(input, options) {
    const result = validateRecord(input);

    if (!result.valid) {
      const error = new Error("Invalid " + definition.key + " record");
      error.validationErrors = result.errors;
      throw error;
    }

    const settings = options || {};

    return {
      ...input,
      id: input.id || (
        settings.idFactory
          ? settings.idFactory()
          : definition.key + "-" + Date.now().toString(36)
      ),
      createdAt: input.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  function summarizeRecords(records) {
    const items = Array.isArray(records) ? records : [];

    return {
      feature: definition.key,
      title: definition.title,
      total: items.length,
      valid: items.filter(item => validateRecord(item).valid).length,
      invalid: items.filter(item => !validateRecord(item).valid).length
    };
  }

  const feature = Object.freeze({
    definition,
    validateRecord,
    createRecord,
    summarizeRecords
  });

  root.StitchHubFeatureFoundations =
    root.StitchHubFeatureFoundations || {};

  root.StitchHubFeatureFoundations[definition.key] = feature;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = feature;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
