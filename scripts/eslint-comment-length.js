const MAX_LINES = 3;

function groupAdjacentLineComments(comments, lines) {
  const groups = [];
  for (const comment of comments) {
    const last = groups.at(-1);
    const ownLine = lines[comment.loc.start.line - 1].trimStart().startsWith("//");
    if (last && ownLine && last.end.loc.end.line + 1 === comment.loc.start.line) {
      last.end = comment;
    } else {
      groups.push({ start: comment, end: comment });
    }
  }
  return groups;
}

/** Caps comments inside code at three lines. JSDoc is exempt: it documents a public interface. */
export default {
  meta: {
    type: "suggestion",
    schema: [],
    messages: {
      long: "Comment is {{count}} lines; the cap is 3. Move the knowledge to docs or simplify the code.",
    },
  },
  create(context) {
    const { sourceCode } = context;
    return {
      Program() {
        const comments = sourceCode.getAllComments();
        const lineComments = comments.filter((comment) => comment.type === "Line");
        const blockComments = comments.filter(
          (comment) => comment.type === "Block" && !comment.value.startsWith("*"),
        );
        const groups = [
          ...groupAdjacentLineComments(lineComments, sourceCode.lines),
          ...blockComments.map((comment) => ({ start: comment, end: comment })),
        ];
        for (const { start, end } of groups) {
          const count = end.loc.end.line - start.loc.start.line + 1;
          if (count > MAX_LINES) {
            context.report({
              loc: { start: start.loc.start, end: end.loc.end },
              messageId: "long",
              data: { count },
            });
          }
        }
      },
    };
  },
};
