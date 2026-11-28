export function validId(value) {
  return typeof value === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function parseDate(value, label = 'Date') {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) {
    const error = new Error(`${label} must be a valid date.`);
    error.status = 400;
    throw error;
  }
  return date;
}

export function assertAmount(value, label = 'Amount', allowZero = false) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || (allowZero ? amount < 0 : amount <= 0)) {
    const error = new Error(`${label} ${allowZero ? 'cannot be negative' : 'must be greater than zero'}.`);
    error.status = 400;
    throw error;
  }
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function assertGroupUsers(group, userIds) {
  const members = new Set(group.members.map((member) => String(member.userId ?? member.user?.id ?? member.id ?? member._id)));
  if (userIds.some((id) => !members.has(String(id)))) {
    const error = new Error('All selected users must be members of this group.');
    error.status = 400;
    throw error;
  }
}
