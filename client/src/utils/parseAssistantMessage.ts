export interface ParsedAssistantMessage {
  text: string;
  options: string[];
  allowOther: boolean;
}

export const parseAssistantMessage = (raw: string): ParsedAssistantMessage => {
  const options: string[] = [];

  let text = raw.replace(
    /\[QUESTION_OPTIONS:([^\]]*)\]/g,
    (_match, group: string) => {
      options.push(
        ...group
          .split("|")
          .map((opt) => opt.trim())
          .filter(Boolean),
      );
      return "";
    },
  );

  const allowOther = /\[QUESTION_ALLOW_OTHER\]/.test(text);
  text = text.replace(/\[QUESTION_ALLOW_OTHER\]/g, "");

  text = text
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { text, options, allowOther };
};

export const stripPartialMarkerTail = (text: string): string => {
  const lastOpen = text.lastIndexOf("[");
  if (lastOpen === -1) return text;
  const lastClose = text.lastIndexOf("]");
  if (lastClose > lastOpen) return text;
  return text.slice(0, lastOpen);
};
