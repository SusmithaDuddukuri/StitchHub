"use strict";

/**
 * Shipment tracking records
 *
 * Defines shipment tracking milestones and carrier references.
 *
 * Standalone extension foundation.
 * Not connected to application routes, UI, or persistence.
 */

const definition = Object.freeze({
  key: "shipment-tracking",
  title: "Shipment tracking records",
  description: "Defines shipment tracking milestones and carrier references.",
  requiredFields: ["orderId","trackingNumber"]
});

function validate(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    return { valid: false, errors: ["A record object is required."] };
  }

  const errors = definition.requiredFields
    .filter((field) => {
      const value = record[field];
      return value === undefined || value === null || value === "";
    })
    .map((field) => field + " is required.");

  return { valid: errors.length === 0, errors };
}

function createRecord(input) {
  const result = validate(input);

  if (!result.valid) {
    return { success: false, errors: result.errors };
  }

  return {
    success: true,
    record: {
      ...input,
      module: definition.key,
      createdAt: new Date().toISOString()
    }
  };
}

module.exports = Object.freeze({
  definition,
  validate,
  createRecord
});
