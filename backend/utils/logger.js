const db = require('../config/db');

/**
 * Log an action to the audit_logs table
 * @param {Object} logData
 * @param {number} logData.userId - ID of the user performing the action
 * @param {string} logData.action - Action name (e.g., 'APPROVE_EVENT')
 * @param {string} logData.targetType - Type of entity acted upon (e.g., 'event')
 * @param {number} logData.targetId - ID of the target entity
 * @param {Object} [logData.oldValues] - Previous state of the entity
 * @param {Object} [logData.newValues] - New state of the entity
 * @param {string} [logData.details] - Additional contextual information
 * @param {string} [logData.ipAddress] - IP address of the user
 */
const logAction = async ({
  userId,
  action,
  targetType,
  targetId,
  oldValues = null,
  newValues = null,
  details = null,
  ipAddress = null
}) => {
  try {
    const query = `
      INSERT INTO audit_logs (user_id, action, target_type, target_id, old_values, new_values, details, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      userId,
      action,
      targetType,
      targetId,
      oldValues ? JSON.stringify(oldValues) : null,
      newValues ? JSON.stringify(newValues) : null,
      details,
      ipAddress
    ];

    await db.promise().query(query, values);
    console.log(`[AuditLog] ${action} on ${targetType}:${targetId} by User:${userId}`);
  } catch (error) {
    console.error('❌ Failed to save audit log:', error);
    // Don't throw error to prevent breaking the main flow
  }
};

module.exports = {
  logAction
};
