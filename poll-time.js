// Server 213 runs eleven hours behind Korea. Work in fixed offsets so an
// operator's device timezone (including its DST rules) never changes a poll.
window.PollTime = (() => {
  const hour = 3600000;
  const kstOffset = 9 * hour;
  const svtOffset = kstOffset - 11 * hour;

  function kstInput(value) {
    if (!value) return '';
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? new Date(ms + kstOffset).toISOString().slice(0, 16) : '';
  }

  function fromKstInput(value, original) {
    if (!value) return null;
    // datetime-local displays minutes. Preserve the original seconds and
    // fractional seconds when editing a title or another unrelated field.
    if (original && kstInput(original) === value) return original;
    const ms = Date.parse(value + '+09:00');
    return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
  }

  function deadline(value, locale) {
    if (!value) return null;
    const ms = Date.parse(value);
    if (!Number.isFinite(ms)) return null;
    const korea = new Date(ms + kstOffset);
    const server = new Date(ms + svtOffset);
    const fmt = new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC', hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
      month: 'short', day: 'numeric',
      year: korea.getUTCFullYear() === server.getUTCFullYear() ? undefined : 'numeric'
    });
    return { iso: new Date(ms).toISOString(), kst: fmt.format(korea), svt: fmt.format(server) };
  }

  return Object.freeze({ kstInput, fromKstInput, deadline });
})();
