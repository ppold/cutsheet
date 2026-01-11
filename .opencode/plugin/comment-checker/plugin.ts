import type { Plugin } from "@opencode-ai/plugin"
import { createCommentCheckerHooks } from "./index"

export const CommentCheckerPlugin: Plugin = async () => {
  const hooks = createCommentCheckerHooks()

  return {
    "tool.execute.before": hooks["tool.execute.before"],
    "tool.execute.after": hooks["tool.execute.after"],
  }
}

export default CommentCheckerPlugin
