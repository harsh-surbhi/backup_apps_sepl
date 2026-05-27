export const getDashboardFilterParams = (state = {}) => {
  if (!state) {
    return {};
  }

  const params = {};

  if (state.filter) {
    const filter = state.filter;
    params.filter = filter;

    if (filter === 'CUSTOM') {
      if (state?.fromDate) params.fromDate = state.fromDate;
      if (state?.toDate) params.toDate = state.toDate;
    }
  }

  if (state?.policy_holder_id) {
    params.policy_holder_id = state.policy_holder_id;
  }

  return params;
};

export const resolveDashboardDateRange = (filterParams = {}) => {
  if (!filterParams || !filterParams.filter) {
    return null;
  }

  const filter = String(filterParams?.filter || '7_DAYS').toUpperCase();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let fromDate = new Date(today);
  let toDate = new Date(today);

  if (filter === '7_DAYS') {
    fromDate.setDate(today.getDate() - 6);
  } else if (filter === 'LAST_MONTH') {
    // Previous calendar month: 1st to last day of last month
    fromDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    toDate = new Date(today.getFullYear(), today.getMonth(), 0);
  } else if (filter === 'CUSTOM') {
    const from = filterParams?.fromDate ? new Date(filterParams.fromDate) : null;
    const to = filterParams?.toDate ? new Date(filterParams.toDate) : null;

    if (!from || Number.isNaN(from.getTime()) || !to || Number.isNaN(to.getTime())) {
      return null;
    }

    fromDate = from;
    toDate = to;
  }

  fromDate.setHours(0, 0, 0, 0);
  toDate.setHours(23, 59, 59, 999);

  return { fromDate, toDate, filter };
};

export const isDateWithinDashboardFilter = (value, filterParams = {}) => {
  if (!value) return false;

  const range = resolveDashboardDateRange(filterParams);
  if (!range) return true;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;

  return date >= range.fromDate && date <= range.toDate;
};
