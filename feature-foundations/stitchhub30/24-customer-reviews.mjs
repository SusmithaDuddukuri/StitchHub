// StitchHub feature foundation: Add tailor customer review records
// Area: Customer engagement
//
// Standalone metadata and validation contract.
// This module does not independently implement production,
// payments, messaging, inventory persistence, or marketplace APIs.

export const definition = Object.freeze({
  id: "customer-reviews",
  title: "Add tailor customer review records",
  area: "Customer engagement",
  description: "Store customer feedback and ratings for completed tailoring orders.",
  version: 1,
  requiredFields: Object.freeze(["reviewId","orderId","customerId","tailorId","rating","comment","createdAt"])
});

export function validateRecord(record) {
  if (
    record === null ||
    typeof record !== "object" ||
    Array.isArray(record)
  ) {
    return {
      valid: false,
      errors: ["A record object is required."]
    };
  }

  const errors = [];

  for (const field of definition.requiredFields) {
    if (
      !Object.prototype.hasOwnProperty.call(record, field) ||
      record[field] === undefined ||
      record[field] === null
    ) {
      errors.push("Missing required field: " + field);
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

export function createRecord(values = {}) {
  if (
    values === null ||
    typeof values !== "object" ||
    Array.isArray(values)
  ) {
    throw new TypeError("Record values must be an object.");
  }

  const record = {
    ...values,
    featureId: definition.id,
    schemaVersion: definition.version
  };

  const validation = validateRecord(record);

  if (!validation.valid) {
    throw new TypeError(validation.errors.join(" "));
  }

  return Object.freeze(record);
}

export function summarizeRecords(records = []) {
  if (!Array.isArray(records)) {
    throw new TypeError("Expected an array of records.");
  }

  const validCount = records.filter(
    (record) => validateRecord(record).valid
  ).length;

  return Object.freeze({
    featureId: definition.id,
    total: records.length,
    valid: validCount,
    invalid: records.length - validCount
  });
}