// URLSearchParams handles Unicode (including incomplete surrogate pairs) safely.
// URI bodies use percent-encoded spaces rather than form-encoded plus signs.
export const uriComponent = (value: string) => new URLSearchParams({ v: value }).toString().slice(2).replace(/\+/g, '%20');
