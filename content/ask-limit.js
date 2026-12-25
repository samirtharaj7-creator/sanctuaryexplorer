export const QUESTIONS_PER_DAY = 5;
export const askLimitMessage = `You've asked your ${QUESTIONS_PER_DAY} questions for today. Please come back tomorrow.`;

// Counts this device's questions for the day, starting again at its own midnight. The count is kept
// on the device and never sent anywhere. `read` and `write` keep one short text between visits.
export function createAskLimit({ read, write, now = () => new Date() }) {
  let kept = ""; // still holds until the page or app closes where nothing can be saved

  const today = () => {
    const d = now();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  };
  const used = () => {
    let text = "";
    try {
      text = read() || "";
    } catch {}
    const [day, count] = (text || kept).split(" ");
    return day === today() && Number(count) > 0 ? Number(count) : 0;
  };
  const save = count => {
    kept = `${today()} ${count}`;
    try {
      write(kept);
    } catch {}
  };

  return {
    // Counts a question as it is sent. False when today's are used up.
    take() {
      const count = used();
      if (count >= QUESTIONS_PER_DAY) return false;
      save(count + 1);
      return true;
    },
    // A question that got no answer doesn't count.
    giveBack() {
      const count = used();
      if (count > 0) save(count - 1);
    }
  };
}
