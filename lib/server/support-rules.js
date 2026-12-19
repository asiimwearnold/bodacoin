const constants = require("../constants.json");

const SUPPORT_CATEGORIES = Object.freeze([...constants.SUPPORT_CATEGORIES]);
const SUPPORT_STATUSES = Object.freeze([...constants.SUPPORT_STATUSES]);
const SUPPORT_PRIORITIES = Object.freeze([...constants.SUPPORT_PRIORITIES]);
const MIN_SUBJECT_LENGTH = 3;
const MAX_SUBJECT_LENGTH = 120;
const MIN_MESSAGE_LENGTH = 10;
const MAX_MESSAGE_LENGTH = 2000;
const MAX_RESOLUTION_LENGTH = 2000;

function validateSupportCaseInput({ subject, category, message }) {
  const subjectText = typeof subject === "string" ? subject.trim() : "";
  const messageText = typeof message === "string" ? message.trim() : "";
  const categoryValue = typeof category === "string" ? category.trim().toLowerCase() : "";
  if (subjectText.length < MIN_SUBJECT_LENGTH || subjectText.length > MAX_SUBJECT_LENGTH) {
    return { error: `Enter a subject from ${MIN_SUBJECT_LENGTH} to ${MAX_SUBJECT_LENGTH} characters.` };
  }
  if (!SUPPORT_CATEGORIES.includes(categoryValue)) {
    return { error: "Choose a valid support category." };
  }
  if (messageText.length < MIN_MESSAGE_LENGTH || messageText.length > MAX_MESSAGE_LENGTH) {
    return { error: `Enter a message from ${MIN_MESSAGE_LENGTH} to ${MAX_MESSAGE_LENGTH} characters.` };
  }
  return { value: { subject: subjectText, category: categoryValue, message: messageText } };
}

function validateSupportUpdate({ status, priority, resolution, assignedTo }) {
  const value = {};
  if (status !== undefined) {
    if (!SUPPORT_STATUSES.includes(status)) return { error: "Choose a valid case status." };
    value.status = status;
  }
  if (priority !== undefined) {
    if (!SUPPORT_PRIORITIES.includes(priority)) return { error: "Choose a valid case priority." };
    value.priority = priority;
  }
  if (resolution !== undefined) {
    const text = typeof resolution === "string" ? resolution.trim() : "";
    if (text.length > MAX_RESOLUTION_LENGTH) {
      return { error: `Resolution must be ${MAX_RESOLUTION_LENGTH} characters or fewer.` };
    }
    value.resolution = text || null;
  }
  if (assignedTo !== undefined) {
    const text = typeof assignedTo === "string" ? assignedTo.trim() : "";
    if (text.length > 120) return { error: "Assigned-to value is too long." };
    value.assignedTo = text || null;
  }
  if (!Object.keys(value).length) return { error: "Provide at least one field to update." };
  return { value };
}

module.exports = {
  SUPPORT_CATEGORIES,
  SUPPORT_STATUSES,
  SUPPORT_PRIORITIES,
  validateSupportCaseInput,
  validateSupportUpdate,
};
