import type { ReactNode } from "react";
import { Link } from "@mui/material";

const URL_PATTERN = /(https?:\/\/[^\s]+)/g;
const BOLD_PATTERN = /\*\*([^*]+)\*\*/g;

export const formatMessageText = (text: string): ReactNode[] => {
  return text.split("\n").map((line, lineIndex, lines) => {
    const nodes = renderInline(line);
    return (
      <span key={lineIndex}>
        {nodes}
        {lineIndex < lines.length - 1 && <br />}
      </span>
    );
  });
};

const renderInline = (line: string): ReactNode[] => {
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;

  const combined = new RegExp(
    `${URL_PATTERN.source}|${BOLD_PATTERN.source}`,
    "g",
  );
  let match: RegExpExecArray | null;

  while ((match = combined.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(<span key={key++}>{line.slice(lastIndex, match.index)}</span>);
    }

    if (match[1]) {
      parts.push(
        <Link
          key={key++}
          href={match[1]}
          target="_blank"
          rel="noopener noreferrer"
          color="secondary.dark"
        >
          {match[1]}
        </Link>,
      );
    } else if (match[2]) {
      parts.push(
        <strong key={key++} style={{ fontWeight: 700 }}>
          {match[2]}
        </strong>,
      );
    }

    lastIndex = combined.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(<span key={key++}>{line.slice(lastIndex)}</span>);
  }

  return parts;
};
