import { getSandbox, proxyToSandbox, type Sandbox } from "@cloudflare/sandbox"

export { Sandbox } from "@cloudflare/sandbox"

interface Env {
  Sandbox: DurableObjectNamespace<Sandbox>
  ANTHROPIC_API_KEY: string
  R2_ACCOUNT_ID?: string
  AWS_ACCESS_KEY_ID?: string
  AWS_SECRET_ACCESS_KEY?: string
  R2_BUCKET_NAME?: string
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const sandboxId = url.searchParams.get("id") || "default"

    const sandbox = getSandbox(env.Sandbox, sandboxId)

    if (url.pathname === "/health") {
      return Response.json({ status: "ok", sandboxId })
    }

    if (url.pathname === "/exec") {
      const body = await request.json<{ command: string }>()
      const result = await sandbox.exec(body.command)
      return Response.json({
        stdout: result.stdout,
        stderr: result.stderr,
        exitCode: result.exitCode,
        success: result.success,
      })
    }

    if (url.pathname === "/opencode") {
      const body = await request.json<{ prompt: string; workdir?: string }>()
      const workdir = body.workdir || "/workspace"

      await sandbox.exec(`mkdir -p ${workdir}`)

      const result = await sandbox.exec(
        `cd ${workdir} && ANTHROPIC_API_KEY=${env.ANTHROPIC_API_KEY} opencode "${body.prompt}"`,
        { timeout: 300_000 }
      )

      return Response.json({
        stdout: result.stdout,
        stderr: result.stderr,
        exitCode: result.exitCode,
        success: result.success,
      })
    }

    if (url.pathname === "/files/read") {
      const filePath = url.searchParams.get("path")
      if (!filePath) {
        return Response.json({ error: "path required" }, { status: 400 })
      }
      const file = await sandbox.readFile(filePath)
      return Response.json({ content: file.content })
    }

    if (url.pathname === "/files/write" && request.method === "POST") {
      const body = await request.json<{ path: string; content: string }>()
      await sandbox.writeFile(body.path, body.content)
      return Response.json({ success: true })
    }

    if (url.pathname === "/files/list") {
      const dirPath = url.searchParams.get("path") || "/workspace"
      const result = await sandbox.exec(`ls -la ${dirPath}`)
      return Response.json({
        files: result.stdout,
        success: result.success,
      })
    }

    if (url.pathname.startsWith("/proxy/")) {
      const response = await proxyToSandbox(request, env)
      return response ?? new Response("Proxy failed", { status: 502 })
    }

    return Response.json({
      endpoints: {
        "GET /health": "Health check",
        "POST /exec": "Execute command { command: string }",
        "POST /opencode": "Run OpenCode { prompt: string, workdir?: string }",
        "GET /files/read?path=": "Read file",
        "POST /files/write": "Write file { path: string, content: string }",
        "GET /files/list?path=": "List directory",
        "/proxy/*": "Proxy to sandbox services",
      },
    })
  },
}
