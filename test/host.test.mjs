import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'

const root = mkdtempSync(path.join(tmpdir(), 'dsh-mounts-test-'))
const home = path.join(root, 'home')
const profile = path.join(home, 'profiles', 'test')
const ws = path.join(root, 'workspace')
const wsExternal = path.join(root, 'workspace-external')
const wsMany = path.join(root, 'workspace-many')
const wsHint = path.join(root, 'workspace-hint')
const wsBytes = path.join(root, 'workspace-bytes')
mkdirSync(path.join(profile), { recursive: true })
process.env.DSH_HOME = home
process.env.DSH_PROFILE = 'test'
process.env.DSH_PROFILE_DIR = profile

function write(file, text) {
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, text, 'utf8')
}

write(path.join(ws, 'memory', 'MEMORY.md'), '# Memory\n')
write(path.join(ws, '.dsh', 'memory', 'extra.md'), '# Extra\n')
write(path.join(ws, 'AGENTS.local.md'), '# Local\n\n## One\n\n## Two\n')
write(
  path.join(ws, '.dsh', 'mcp.json'),
  JSON.stringify({ mcpServers: { demo: { command: 'node', args: ['server.js'] } } }),
)
write(
  path.join(wsExternal, '.mcp.json'),
  JSON.stringify({ mcpServers: { external: { command: 'npx', args: ['server'] } } }),
)
write(path.join(wsExternal, 'mirror-memory', 'main', 'MEMORY.md'), '# Mirror\n')
write(path.join(wsExternal, 'HANDOVER.md'), '# Handover\n')
for (let index = 1; index <= 22; index += 1) {
  const name = 'm' + String(index).padStart(2, '0') + '.md'
  write(path.join(wsMany, 'memory', name), '# Many\n')
}
const bigMemoryBytes = 70 * 1024
write(path.join(wsBytes, 'memory', 'big.md'), 'x'.repeat(bigMemoryBytes))
write(path.join(wsBytes, 'memory', 'small.md'), '# Small\n')
write(path.join(wsHint, '.dsh-mounts', 'handoff.md'), '# Hint\n> 摘要：summary line。\nnext step\nsecret-body\n')
const wsPreview = path.join(root, 'workspace-preview')
write(path.join(wsPreview, '.dsh-mounts', 'handoff.md'), '# 交接\n\n> 读者：后来的人\n> 摘要：真实摘要\n\n正文\n')
const wsFallback = path.join(root, 'workspace-fallback')
write(path.join(wsFallback, '.dsh-mounts', 'handoff.md'), '# 交接\n\n> 读者：后来的人\n\n正文\n')
const wsPeriod = path.join(root, 'workspace-period')
write(path.join(wsPeriod, '.dsh-mounts', 'handoff.md'), '> 摘要：真实摘要。\n')
const wsMemoryOnly = path.join(root, 'workspace-memory-only')
write(path.join(wsMemoryOnly, '.dsh', 'memory', 'MEMORY.md'), '# Memory only\n')
const wsSkillsOnly = path.join(root, 'workspace-skills-only')
write(path.join(wsSkillsOnly, '.dsh', 'skills', 'demo', 'SKILL.md'), '# Demo\n')
const wsSilent = path.join(root, 'workspace-silent')
mkdirSync(wsSilent, { recursive: true })
const wsNested = path.join(root, 'workspace-nested')
write(path.join(wsNested, 'memory', 'note.md'), '# Note\n')
write(path.join(wsNested, 'memory', 'archive', 'deep.md'), '# Deep\n')
const wsFolded = path.join(root, 'workspace-folded')
write(path.join(wsFolded, 'memory', 'a.md'), '# A old\n')
write(path.join(wsFolded, '.dsh', 'memory', 'a.md'), '# A new\n')
const wsBig = path.join(root, 'workspace-big')
write(path.join(wsBig, 'memory', 'one.md'), 'x'.repeat(120 * 1024))
const wsIndexGap = path.join(root, 'workspace-index-gap')
write(path.join(wsIndexGap, 'memory', 'MEMORY.md'), '# Index\n\n- nothing listed\n')
write(path.join(wsIndexGap, 'memory', 'other.md'), '# Other\n')
const wsIndexOk = path.join(root, 'workspace-index-ok')
write(path.join(wsIndexOk, 'memory', 'MEMORY.md'), '# Index\n\n- alpha.md\n')
write(path.join(wsIndexOk, 'memory', 'alpha.md'), '# Alpha\n')
const wsIndexPartial = path.join(root, 'workspace-index-partial')
write(path.join(wsIndexPartial, 'memory', 'MEMORY.md'), '# Index\n\n- known.md\n')
write(path.join(wsIndexPartial, 'memory', 'known.md'), '# Known\n')
write(path.join(wsIndexPartial, 'memory', 'extra.md'), '# Extra\n')
const wsStep = path.join(root, 'workspace-step')
write(
  path.join(wsStep, '.dsh-mounts', 'handoff.md'),
  '# 交接\n\n> 摘要：现状\n\n## 下一步\n\n---\n\n- 修好登录\n',
)

const routes = new Map()
const listeners = new Map()
const sessionStore = []
const tools = []
const ctx = {
  get(name) {
    if (name === 'workspaceRegistry') {
      return {
        list: () => [
          { path: ws, updatedAt: '2026-01-02T00:00:00Z' },
          { path: wsExternal, updatedAt: '2026-01-01T00:00:00Z' },
          { path: wsMany, updatedAt: '2025-12-31T00:00:00Z' },
          { path: wsBytes, updatedAt: '2025-12-30T00:00:00Z' },
          { path: wsNested, updatedAt: '2025-12-29T00:00:00Z' },
          { path: wsFolded, updatedAt: '2025-12-28T00:00:00Z' },
          { path: wsBig, updatedAt: '2025-12-27T00:00:00Z' },
          { path: wsIndexGap, updatedAt: '2025-12-26T00:00:00Z' },
          { path: wsIndexOk, updatedAt: '2025-12-25T00:00:00Z' },
          { path: wsIndexPartial, updatedAt: '2025-12-24T00:00:00Z' },
        ],
      }
    }
    if (name === 'sessions') {
      return {
        list: () => sessionStore,
        get: (id) => sessionStore.find((item) => item.id === id) || null,
      }
    }
    if (name === 'skills') {
      return {
        list: async ({ cwd }) => [          {
            name: 'demo',
            source: 'project-dsh',
            description: 'demo skill',
            invocation: { modelInvocable: true, userInvocable: true },
            path: path.join(cwd, '.dsh', 'skills', 'demo', 'SKILL.md'),
          },
        ],
      }
    }
    if (name === 'tools') {
      return {
        register(definition) {
          tools.push(definition)
          return () => {}
        },
        schemas: () => [{ name: 'working_directory' }, { name: 'mcp__demo__ping' }],
      }
    }
    return undefined
  },
  effect(fn) {
    fn()
  },
  on(event, listener) {
    listeners.set(event, listener)
    return () => listeners.delete(event)
  },
  webServer: {
    register({ path: routePath, handler }) {
      routes.set(routePath, handler)
      return () => routes.delete(routePath)
    },
  },
}

const { apply, handoffPreview, nextStepFromHandoff, teamMembers } = await import('../index.js')
apply(ctx, {})

function call(handler, { method = 'GET', url = '/dsh-mounts/api', body, headers } = {}) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter()
    req.method = method
    req.url = url
    req.headers = headers || { host: '127.0.0.1:1234' }
    const res = {
      statusCode: 0,
      headers: {},
      setHeader(key, value) {
        this.headers[key] = value
      },
      end(payload) {
        resolve({ status: this.statusCode, headers: this.headers, body: payload })
      },
    }
    handler(req, res).catch(reject)
    if (body !== undefined) req.emit('data', Buffer.from(body))
    req.emit('end')
  })
}

const json = (response) => JSON.parse(response.body)
const api = () => routes.get('/dsh-mounts/api')
const handoff = () => routes.get('/dsh-mounts/handoff')

test.after(() => rmSync(root, { recursive: true, force: true }))

test('snapshot reads standard memory and project MCP', async () => {
  const response = await call(api())
  assert.equal(response.status, 200)
  const data = json(response)
  const entry = data.workspaces.find((item) => item.path === ws)
  assert.equal(entry.rules.length, 1)
  assert.equal(entry.memory.count, 2)
  assert.equal(entry.projectMcp.length, 1)
  assert.equal(entry.projectMcp[0].sourceKind, 'dsh')
  assert.equal(data.effective.scope, 'catalog')
  assert.equal(data.effective.tools.mcp, 1)
  assert.equal(data.briefWorkspace, 'workspace')
  assert.match(data.brief, /## 预设 MCP/)
  assert.match(data.brief, /## 最近交接/)
  assert.match(data.brief, /写入位置/)
  assert.match(data.brief, /目录：/)
  assert.match(data.brief, /技能：生效/)
  assert.match(data.brief, /MCP 工具/)
  assert.match(data.brief, /- 生成：\d{4}-\d{2}-\d{2} \d{2}:\d{2}/)
})

test('external .mcp.json is marked external and mirrors are not memory', async () => {
  const response = await call(api(), {
    url: '/dsh-mounts/api?workspace=workspace-external',
  })
  const data = json(response)
  const entry = data.workspaces.find((item) => item.path === wsExternal)
  assert.equal(entry.memory.count, 0)
  assert.equal(entry.projectMcp[0].sourceKind, 'external')
  assert.equal(data.briefWorkspace, 'workspace-external')
  assert.match(data.brief, /## 项目 MCP/)
  assert.match(data.brief, /疑似交接（未确认）/)
})

test('unknown workspace is rejected instead of falling back', async () => {
  const response = await call(api(), { url: '/dsh-mounts/api?workspace=workspace-typo' })
  assert.equal(response.status, 404)
  assert.match(response.body, /workspace not found/)
})

test('memory list keeps names beyond the display cap', async () => {
  const response = await call(api(), {
    url: '/dsh-mounts/api?workspace=workspace-many',
  })
  const data = json(response)
  const entry = data.workspaces.find((item) => item.path === wsMany)
  assert.equal(entry.memory.count, 22)
  assert.match(data.brief, /其余 2 个：m21\.md、m22\.md/)
})

test('brief marks only large memory files with their byte size', async () => {
  const response = await call(api(), { url: '/dsh-mounts/api?workspace=workspace-bytes' })
  const data = json(response)
  assert.equal(data.briefWorkspace, 'workspace-bytes')
  const entry = data.workspaces.find((item) => item.path === wsBytes)
  assert.equal(entry.memory.count, 2)
  const big = entry.memory.files.find((item) => item.name === 'big.md')
  const small = entry.memory.files.find((item) => item.name === 'small.md')
  assert.equal(big.bytes, bigMemoryBytes)
  assert.match(data.brief, /- big\.md（\d{4}-\d{2}-\d{2}，71680 B）/)
  assert.match(data.brief, /- small\.md（\d{4}-\d{2}-\d{2}）/)
  assert.doesNotMatch(data.brief, /small\.md（[^）]*B/)
})

test('memory scan ignores nested subdirectories', async () => {
  const data = json(await call(api(), { url: '/dsh-mounts/api?workspace=workspace-nested' }))
  const entry = data.workspaces.find((item) => item.path === wsNested)
  assert.equal(entry.memory.count, 1)
  assert.match(data.brief, /- 共 1 个文件/)
  assert.match(data.brief, /note\.md/)
  assert.doesNotMatch(data.brief, /deep\.md/)
})

test('same-name files across memory dirs fold to one entry', async () => {
  const data = json(await call(api(), { url: '/dsh-mounts/api?workspace=workspace-folded' }))
  const entry = data.workspaces.find((item) => item.path === wsFolded)
  assert.equal(entry.memory.count, 2)
  assert.equal(entry.memory.folded, 1)
  assert.match(data.brief, /合并同名 1 个/)
  assert.equal((data.brief.match(/a\.md/g) || []).length, 1)
})

test('oversized memory file keeps its byte size and feeds the size line', async () => {
  const data = json(await call(api(), { url: '/dsh-mounts/api?workspace=workspace-big' }))
  assert.match(data.brief, /- one\.md（\d{4}-\d{2}-\d{2}，122880 B）/)
  assert.match(data.brief, /- 体量：120\.0 KB，最大 120\.0 KB/)
})

test('brief reports index entries the index does not list', async () => {
  const data = json(await call(api(), { url: '/dsh-mounts/api?workspace=workspace-index-gap' }))
  assert.match(data.brief, /- 索引：MEMORY\.md ✓（未列出 1 篇）/)
  assert.doesNotMatch(data.brief, /索引：未发现/)
})

test('index line omits zero-count noise when nothing is listed', async () => {
  const brief = json(await call(api(), { url: '/dsh-mounts/api?workspace=workspace-index-gap' })).brief
  assert.doesNotMatch(brief, /列出 0 篇/)
  assert.match(brief, /未列出 1 篇/)
})

test('index line reports agreement and partial coverage', async () => {
  const ok = json(await call(api(), { url: '/dsh-mounts/api?workspace=workspace-index-ok' })).brief
  assert.match(ok, /- 索引：MEMORY\.md ✓（列出 1 篇，与索引一致）/)
  assert.doesNotMatch(ok, /未列出/)
  const partial = json(await call(api(), { url: '/dsh-mounts/api?workspace=workspace-index-partial' })).brief
  assert.match(partial, /- 索引：MEMORY\.md ✓（列出 1 篇，未列出 1 篇）/)
})

test('memory count line ends without a colon', async () => {
  const brief = json(await call(api(), { url: '/dsh-mounts/api?workspace=workspace-folded' })).brief
  const line = brief.split('\n').find((item) => item.includes('个文件'))
  assert.equal(line, '- 共 2 个文件（合并同名 1 个）')
  assert.doesNotMatch(line, /：$/)
})

test('memory dates use the local calendar day', async () => {
  const file = path.join(ws, 'memory', 'date-edge.md')
  write(file, '# Date edge\n')
  const localMidnight = new Date(2026, 0, 1, 0, 30)
  utimesSync(file, localMidnight, localMidnight)

  const data = json(await call(api()))
  assert.match(data.brief, /date-edge\.md（2026-01-01）/)
})

test('agent/created injects a complete UserMessage', async () => {
  const handler = listeners.get('agent/created')
  assert.ok(handler)
  const injected = []
  const agent = {
    session: { header: { cwd: wsHint } },
    inject: (payload) => injected.push(payload),
  }
  await handler({ agent, source: 'startup' })
  assert.equal(injected.length, 1)
  assert.equal(injected[0].role, 'user')
  assert.match(injected[0].content[0].text, /handoff\.md/)
  assert.match(injected[0].content[0].text, /摘要：summary line/)
  assert.doesNotMatch(injected[0].content[0].text, /摘要：摘要/)
  assert.doesNotMatch(injected[0].content[0].text, /。。/)
  assert.doesNotMatch(injected[0].content[0].text, /secret-body/)
  await handler({ agent, source: 'resume' })
  assert.equal(injected.length, 1)

  const noHandoff = {
    session: { header: { cwd: wsExternal } },
    inject: (payload) => injected.push(payload),
  }
  await handler({ agent: noHandoff, source: 'startup' })
  assert.equal(injected.length, 1)

  const subagent = {
    session: { header: { cwd: wsHint, origin: 'subagent' } },
    inject: (payload) => injected.push(payload),
  }
  await handler({ agent: subagent, source: 'startup' })
  assert.equal(injected.length, 1)
})

test('agent/created hints a memory bank when no handoff exists', async () => {
  const handler = listeners.get('agent/created')
  const injected = []
  const agent = {
    session: { header: { cwd: wsMemoryOnly } },
    inject: (payload) => injected.push(payload),
  }
  await handler({ agent, source: 'startup' })
  assert.equal(injected.length, 1)
  const text = injected[0].content[0].text
  assert.match(text, /本工作区有记忆库（1 个文件/)
  assert.match(text, /\.dsh[\\/]memory/)
  assert.doesNotMatch(text, /handoff\.md/)
})

test('agent/created hints project skills when no handoff or memory exists', async () => {
  const handler = listeners.get('agent/created')
  const injected = []
  const agent = {
    session: { header: { cwd: wsSkillsOnly } },
    inject: (payload) => injected.push(payload),
  }
  await handler({ agent, source: 'startup' })
  assert.equal(injected.length, 1)
  const text = injected[0].content[0].text
  assert.match(text, /本工作区有项目技能（/)
  assert.doesNotMatch(text, /项目技能 \d/)
  assert.match(text, /\.dsh[\\/]skills/)
  assert.doesNotMatch(text, /handoff\.md/)
})

test('agent/created stays silent when the workspace has nothing to hint', async () => {
  const handler = listeners.get('agent/created')
  const injected = []
  const agent = {
    session: { header: { cwd: wsSilent } },
    inject: (payload) => injected.push(payload),
  }
  await handler({ agent, source: 'startup' })
  assert.equal(injected.length, 0)
})

test('agent/created registers a fixed system prompt section instead of a user message', async () => {
  const handler = listeners.get('agent/created')
  const sections = []
  const injected = []
  const sp = {
    section: (definition) => {
      sections.push(definition)
      return () => {}
    },
    getSectionOrder: (name) => (name === 'DEPLOYMENT_PERSONA_PREFIX' ? 0 : 500),
  }
  const agent = {
    session: { header: { cwd: wsMemoryOnly } },
    ctx: {
      get: (name) => (name === 'systemPrompt' ? sp : undefined),
      effect: (fn) => {
        fn()
        return () => {}
      },
    },
    inject: (payload) => injected.push(payload),
  }
  await handler({ agent, source: 'startup' })
  assert.equal(injected.length, 0, 'the user-message fallback must not run')
  assert.equal(sections.length, 1)
  const definition = sections[0]
  assert.equal(definition.name, 'dsh-mounts:hint')
  assert.equal(definition.interpolate, false)
  assert.equal(definition.order, 1)
  assert.match(definition.text, /^本工作区有记忆库：/)
  assert.match(definition.text, /MEMORY\.md 为索引/)
  assert.doesNotMatch(definition.text, /个文件|个技能|\d{4}-\d{2}-\d{2}/)
  await handler({ agent, source: 'resume' })
  assert.equal(sections.length, 1, 'one registration per agent')
  assert.equal(injected.length, 0)
})

test('agent/created falls back to a user message without an agent ctx', async () => {
  const handler = listeners.get('agent/created')
  const injected = []
  const agent = {
    session: { header: { cwd: wsMemoryOnly } },
    inject: (payload) => injected.push(payload),
  }
  await handler({ agent, source: 'startup' })
  assert.equal(injected.length, 1)
  const text = injected[0].content[0].text
  assert.match(text, /本工作区有记忆库（1 个文件/)
  assert.match(text, /project_context/)
})

test('agent/created keeps only the system section when effect throws', async () => {
  const handler = listeners.get('agent/created')
  const sections = []
  const injected = []
  const sp = {
    section: (definition) => {
      sections.push(definition)
      return () => {}
    },
    getSectionOrder: () => 0,
  }
  const agent = {
    session: { header: { cwd: wsMemoryOnly } },
    ctx: {
      get: () => sp,
      effect: () => {
        throw new Error('effect unavailable')
      },
    },
    inject: (payload) => injected.push(payload),
  }
  await handler({ agent, source: 'startup' })
  assert.equal(sections.length, 1)
  assert.equal(injected.length, 0, 'a landed section must not be followed by a fallback message')
})

test('agent/created falls back to a user message when the section throws', async () => {
  const handler = listeners.get('agent/created')
  const injected = []
  const sp = {
    section: () => {
      throw new Error('section unavailable')
    },
    getSectionOrder: () => 0,
  }
  const agent = {
    session: { header: { cwd: wsMemoryOnly } },
    ctx: {
      get: (name) => (name === 'systemPrompt' ? sp : undefined),
      effect: (fn) => fn(),
    },
    inject: (payload) => injected.push(payload),
  }
  await handler({ agent, source: 'startup' })
  assert.equal(injected.length, 1)
  assert.match(injected[0].content[0].text, /本工作区有记忆库（1 个文件/)
})

test('handoff preview prefers the 摘要 quote over the first quote', async () => {
  const handler = listeners.get('agent/created')
  const injected = []
  const agent = {
    session: { header: { cwd: wsPreview } },
    inject: (payload) => injected.push(payload),
  }
  await handler({ agent, source: 'startup' })
  assert.equal(injected.length, 1)
  assert.match(injected[0].content[0].text, /摘要：真实摘要/)
  assert.doesNotMatch(injected[0].content[0].text, /摘要：读者/)
})

test('handoff preview falls back to the first quote without a 摘要 marker', async () => {
  const handler = listeners.get('agent/created')
  const injected = []
  const agent = {
    session: { header: { cwd: wsFallback } },
    inject: (payload) => injected.push(payload),
  }
  await handler({ agent, source: 'startup' })
  assert.equal(injected.length, 1)
  assert.match(injected[0].content[0].text, /摘要：读者：后来的人/)
})

test('handoff hint drops the trailing period of the summary', async () => {
  const handler = listeners.get('agent/created')
  const injected = []
  const agent = {
    session: { header: { cwd: wsPeriod } },
    inject: (payload) => injected.push(payload),
  }
  await handler({ agent, source: 'startup' })
  assert.equal(injected.length, 1)
  assert.match(injected[0].content[0].text, /摘要：真实摘要。开工前/)
  assert.doesNotMatch(injected[0].content[0].text, /。。/)
})

test('handoff POST writes .dsh-mounts/handoff.md and the snapshot reads it', async () => {
  const response = await call(handoff(), {
    method: 'POST',
    body: JSON.stringify({ workspace: ws, text: '# Handoff\nnext step' }),
  })
  assert.equal(response.status, 200)
  assert.equal(readFileSync(path.join(ws, '.dsh-mounts', 'handoff.md'), 'utf8'), '# Handoff\nnext step')
  const data = json(await call(api()))
  const entry = data.workspaces.find((item) => item.path === ws)
  assert.equal(entry.handoff.preview, 'next step')
  assert.ok(entry.handoff.mtime)
})

test('handoff rejects non-POST, unknown workspace, and oversized text', async () => {
  assert.equal((await call(handoff(), { method: 'GET' })).status, 405)
  const unknown = await call(handoff(), {
    method: 'POST',
    body: JSON.stringify({ workspace: path.join(root, 'missing'), text: 'x' }),
  })
  assert.equal(unknown.status, 400)
  const oversized = await call(handoff(), {
    method: 'POST',
    body: JSON.stringify({ workspace: ws, text: 'x'.repeat(21000) }),
  })
  assert.equal(oversized.status, 413)
})

test('project_context tool is registered and reads a workspace', async () => {
  const definition = tools.find((item) => item.name === 'project_context')
  assert.ok(definition)
  const output = await definition.execute(
    { workspace: 'workspace-external' },
    { agent: { session: { header: { cwd: wsExternal } } }, signal: new AbortController().signal },
  )
  assert.match(output.text, /workspace-external/)
  assert.match(output.text, /写入位置/)

  const missing = await definition.execute({ workspace: 'workspace-typo' }, { signal: new AbortController().signal })
  assert.match(missing.text, /未找到工作区/)
  assert.doesNotMatch(missing.text, /## 记忆库/)
})

test('handoffPreview reads 摘要 markers with both colon widths', () => {
  assert.equal(handoffPreview('# 交接\n\n> 摘要：真实摘要\n'), '真实摘要')
  assert.equal(handoffPreview('> 摘要: 真实摘要\n'), '真实摘要')
})

test('handoffPreview strips bold 摘要 markers', () => {
  assert.equal(handoffPreview('> **摘要**：真实摘要\n'), '真实摘要')
  assert.equal(handoffPreview('> **摘要** : 真实摘要\n'), '真实摘要')
})

test('handoffPreview reads English Summary markers case-insensitively', () => {
  assert.equal(handoffPreview('> Summary: real summary\n'), 'real summary')
  assert.equal(handoffPreview('> summary:real summary\n'), 'real summary')
})

test('handoffPreview accepts a full-width colon after Summary', () => {
  assert.equal(handoffPreview('> Summary：全角\n'), '全角')
})

test('handoffPreview prefers 摘要 over Summary and the first quote', () => {
  assert.equal(handoffPreview('> 读者：后来的人\n> Summary: english\n> **摘要**：真实摘要\n'), '真实摘要')
  assert.equal(handoffPreview('> 读者：后来的人\n> Summary: english\n'), 'english')
})

test('handoffPreview falls back to the first quote without a marker', () => {
  assert.equal(handoffPreview('> 读者：后来的人\n\n正文\n'), '读者：后来的人')
})

test('handoffPreview caps a long summary at 160 characters', () => {
  const preview = handoffPreview('> 摘要：' + '示'.repeat(200) + '\n')
  assert.equal(preview.length, 160)
  assert.equal(preview, '示'.repeat(159) + '…')
})

test('brief omits the active session line when there is none', async () => {
  const data = json(await call(api()))
  assert.doesNotMatch(data.brief, /- 活动会话/)
})

test('brief reports active sessions for the workspace and its subdirectories', async () => {
  const now = Date.now()
  sessionStore.push(
    { header: { cwd: ws, createdAt: now - 5 * 60000, origin: 'user' }, seq: 0 },
    { header: { cwd: path.join(ws, 'sub'), createdAt: now - 3 * 60000, origin: 'user' }, seq: 0 },
    { header: { cwd: ws, createdAt: now, origin: 'subagent' }, seq: 0 },
  )
  try {
    const data = json(await call(api()))
    assert.match(data.brief, /- 活动会话：2 个（最近 \d+ 分钟前）/)
  } finally {
    sessionStore.length = 0
  }
})

test('nextStepFromHandoff reads the first actionable line', () => {
  assert.equal(nextStepFromHandoff('# 交接\n\n## 下一步\n\n- 修 A 与 B\n'), '修 A 与 B')
  assert.equal(nextStepFromHandoff('## Next steps\n1. ship it\n'), 'ship it')
})

test('nextStepFromHandoff skips blanks and separators, and returns empty without the section', () => {
  assert.equal(nextStepFromHandoff('## 下一步\n\n---\n\n- 做 B\n'), '做 B')
  assert.equal(nextStepFromHandoff('# 交接\n\n## 现场\n- x\n'), '')
  assert.equal(nextStepFromHandoff(''), '')
})

test('nextStepFromHandoff strips an unchecked checkbox', () => {
  assert.equal(nextStepFromHandoff('## 待办\n- [ ] 修 A\n'), '修 A')
})

test('brief excludes the calling session when asked', async () => {
  const now = Date.now()
  sessionStore.push(
    { id: 'me', header: { cwd: ws, createdAt: now, origin: 'user' }, seq: 0 },
    { id: 'other', header: { cwd: ws, createdAt: now - 60000, origin: 'user' }, seq: 0 },
  )
  try {
    const panel = json(await call(api()))
    assert.match(panel.brief, /- 活动会话：2 个/)
    const definition = tools.find((item) => item.name === 'project_context')
    const output = await definition.execute(
      {},
      {
        agent: { id: 'me', session: { header: { cwd: ws } } },
        signal: new AbortController().signal,
      },
    )
    assert.match(output.text, /- 活动会话：1 个/)
  } finally {
    sessionStore.length = 0
  }
})

test('brief hides the session line when only the caller is active', async () => {
  sessionStore.push({ id: 'me', header: { cwd: ws, createdAt: Date.now(), origin: 'user' }, seq: 0 })
  try {
    const definition = tools.find((item) => item.name === 'project_context')
    const output = await definition.execute(
      {},
      {
        agent: { id: 'me', session: { header: { cwd: ws } } },
        signal: new AbortController().signal,
      },
    )
    assert.doesNotMatch(output.text, /- 活动会话/)
  } finally {
    sessionStore.length = 0
  }
})

test('brief omits the relative time when the session has no timestamp', async () => {
  sessionStore.push({ id: 'other', header: { cwd: ws, origin: 'user' }, seq: 0 })
  try {
    const brief = json(await call(api())).brief
    assert.match(brief, /- 活动会话：1 个/)
    assert.doesNotMatch(brief, /（最近 /)
  } finally {
    sessionStore.length = 0
  }
})

function teamSession(id, cwd, events, inherited = 0) {
  return {
    id,
    header: { cwd, createdAt: Date.now(), origin: 'user' },
    seq: events.length,
    inheritedEventCount: inherited,
    eventAt: (index) => events[index] || null,
  }
}

const modeOn = { type: 'team/mode', data: { enabled: true } }
const teamTask = (id, revision, subject, status, ownerName) => ({
  type: 'team/task',
  data: { teamId: 't1', task: { id, revision, subject, status, ownerName } },
})

function subSession(id, parent) {
  return {
    id,
    header: { cwd: ws, createdAt: Date.now() - 500, origin: 'subagent', parentSession: parent },
    seq: 0,
    inheritedEventCount: 0,
    eventAt: () => null,
  }
}

test('brief reads the official team board from the session log', async () => {
  sessionStore.push(
    teamSession('sess-abc123', ws, [
      modeOn,
      teamTask('a', 1, '写简报', 'pending'),
      teamTask('b', 1, '跑回归', 'in_progress', 'lead'),
    ]),
  )
  try {
    const data = json(await call(api()))
    assert.match(data.brief, /## 团队（官方 Team）/)
    assert.match(data.brief, /- 已开启（会话 sess-abc）/)
    assert.match(data.brief, /- 任务：2（待办 1 \/ 进行 1 \/ 完成 0）/)
    assert.match(data.brief, /- 跑回归（进行，lead）/)
    const entry = data.workspaces.find((item) => item.path === ws)
    assert.equal(entry.team.enabled, true)
    assert.equal(entry.team.tasks.length, 2)
  } finally {
    sessionStore.length = 0
  }
})

test('brief keeps only the newest revision of a team task', async () => {
  sessionStore.push(
    teamSession('sess-rev12345', ws, [
      modeOn,
      teamTask('a', 1, '写简报', 'pending'),
      teamTask('a', 2, '写简报', 'completed'),
    ]),
  )
  try {
    const brief = json(await call(api())).brief
    assert.match(brief, /- 任务：1（待办 0 \/ 进行 0 \/ 完成 1）/)
  } finally {
    sessionStore.length = 0
  }
})

test('brief drops deleted team tasks', async () => {
  sessionStore.push(
    teamSession('sess-del12345', ws, [modeOn, teamTask('a', 1, '写简报', 'pending'), teamTask('a', 2, '写简报', 'deleted')]),
  )
  try {
    const brief = json(await call(api())).brief
    assert.match(brief, /- 任务：0/)
    assert.doesNotMatch(brief, /写简报/)
  } finally {
    sessionStore.length = 0
  }
})

test('brief omits the team section when the workspace has no session', async () => {
  const data = json(await call(api()))
  assert.doesNotMatch(data.brief, /团队（官方 Team）/)
  const entry = data.workspaces.find((item) => item.path === ws)
  assert.equal(entry.team, null)
})

test('brief omits the team section while the team is unused', async () => {
  sessionStore.push(teamSession('sess-off00001', ws, []))
  try {
    const brief = json(await call(api())).brief
    assert.doesNotMatch(brief, /团队（官方 Team）/)
  } finally {
    sessionStore.length = 0
  }
})

test('brief shows an enabled team with no tasks', async () => {
  sessionStore.push(teamSession('sess-on000001', ws, [modeOn]))
  try {
    const brief = json(await call(api())).brief
    assert.match(brief, /## 团队（官方 Team）/)
    assert.match(brief, /- 已开启（会话 sess-on0）/)
    assert.match(brief, /- 任务：0/)
  } finally {
    sessionStore.length = 0
  }
})

test('brief ignores team events a fork inherited', async () => {
  sessionStore.push(teamSession('sess-inherit', ws, [modeOn, teamTask('a', 1, '继承的任务', 'pending')], 2))
  try {
    const brief = json(await call(api())).brief
    assert.doesNotMatch(brief, /团队（官方 Team）/)
    assert.doesNotMatch(brief, /继承的任务/)
  } finally {
    sessionStore.length = 0
  }
})

test('brief counts subagents as team members', async () => {
  sessionStore.push(
    teamSession('lead-0000001', ws, [modeOn]),
    subSession('sub-a', 'lead-0000001'),
    subSession('sub-b', 'lead-0000001'),
    subSession('sub-c', 'sub-a'),
  )
  try {
    const data = json(await call(api()))
    assert.match(data.brief, /- 成员：4（lead \+ 3 个子智能体）/)
    const entry = data.workspaces.find((item) => item.path === ws)
    assert.equal(entry.team.members, 4)
    assert.equal(entry.team.descendants, 3)
    assert.equal(entry.team.depth, 2)
  } finally {
    sessionStore.length = 0
  }
})

test('brief shows a lone lead and hides an unused team', async () => {
  sessionStore.push(teamSession('lead-only001', ws, [modeOn]))
  try {
    const brief = json(await call(api())).brief
    assert.match(brief, /- 成员：1/)
    assert.doesNotMatch(brief, /lead \+ /)
  } finally {
    sessionStore.length = 0
  }
  sessionStore.push(teamSession('lead-off-001', ws, []))
  try {
    const brief = json(await call(api())).brief
    assert.doesNotMatch(brief, /团队（官方 Team）/)
  } finally {
    sessionStore.length = 0
  }
})

test('brief ignores subagents that hang off another root', async () => {
  sessionStore.push(teamSession('lead-x000001', ws, [modeOn]), subSession('sub-other', 'ghost-root'))
  try {
    const brief = json(await call(api())).brief
    assert.match(brief, /- 成员：1/)
  } finally {
    sessionStore.length = 0
  }
})

test('teamMembers survives a parent cycle', () => {
  const node = (id, parent) => ({ id, header: { parentSession: parent } })
  assert.deepEqual(teamMembers([node('a'), node('b', 'a'), node('c', 'a'), node('d', 'b')], 'a'), {
    descendants: 3,
    depth: 2,
  })
  assert.deepEqual(teamMembers([node('a', 'b'), node('b', 'a')], 'a'), { descendants: 1, depth: 1 })
  assert.deepEqual(teamMembers([node('x', 'ghost')], 'a'), { descendants: 0, depth: 0 })
})

test('agent/created appends the handoff next step to the fallback hint', async () => {
  const handler = listeners.get('agent/created')
  const injected = []
  const agent = { session: { header: { cwd: wsStep } }, inject: (payload) => injected.push(payload) }
  await handler({ agent, source: 'startup' })
  assert.equal(injected.length, 1)
  assert.match(injected[0].content[0].text, /；下一步：修好登录/)
  assert.doesNotMatch(injected[0].content[0].text, /下一步：无/)
})

test('agent/created puts the handoff next step into the system section', async () => {
  const handler = listeners.get('agent/created')
  const sections = []
  const sp = {
    section: (definition) => {
      sections.push(definition)
      return () => {}
    },
    getSectionOrder: () => 0,
  }
  const agent = {
    session: { header: { cwd: wsStep } },
    ctx: { get: () => sp, effect: (fn) => fn() },
    inject: () => {},
  }
  await handler({ agent, source: 'startup' })
  assert.equal(sections.length, 1)
  assert.match(sections[0].text, /下一步：修好登录/)
  assert.doesNotMatch(sections[0].text, /下一步：无/)
})
