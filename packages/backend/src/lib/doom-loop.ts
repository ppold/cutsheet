const DEFAULT_THRESHOLD = 3

export class DoomLoopDetector {
  private history: Array<{ hash: string; toolName: string }> = []
  private readonly threshold: number

  constructor(threshold = DEFAULT_THRESHOLD) {
    this.threshold = threshold
  }

  record(toolName: string, input: unknown): void {
    this.history.push({
      hash: JSON.stringify({ toolName, input }),
      toolName,
    })
  }

  isLooping(): { detected: boolean; toolName?: string } {
    if (this.history.length < this.threshold) {
      return { detected: false }
    }

    const recent = this.history.slice(-this.threshold)
    const first = recent[0]
    if (!first) {
      return { detected: false }
    }

    const allMatch = recent.every((call) => call.hash === first.hash)
    return {
      detected: allMatch,
      toolName: allMatch ? first.toolName : undefined,
    }
  }

  reset(): void {
    this.history = []
  }
}
