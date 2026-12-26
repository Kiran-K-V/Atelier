/** "on Sunday 27 December, 14:30": the review opens at a time, not at midnight. */
export const reviewDate = (at: number): string =>
  `on ${new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(at)}`
