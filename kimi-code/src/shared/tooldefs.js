// 인공지능에게 알려 주는 도구 설명 (서버와 화면이 같이 씁니다)

const fn = (name, description, properties, required = []) => ({
  type: 'function',
  function: { name, description, parameters: { type: 'object', properties, required, additionalProperties: false } },
});

export const TOOL_DEFS = {
  write_file: fn(
    'write_file',
    'Create a new file or completely overwrite an existing file in the project workspace. Parent folders are created automatically. Always write the COMPLETE file content (no placeholders, no "rest unchanged" comments). For small changes to an existing file prefer edit_file.',
    {
      path: { type: 'string', description: 'Relative path, e.g. "src/main.py" or "index.html"' },
      content: { type: 'string', description: 'Full file content' },
    },
    ['path', 'content'],
  ),
  edit_file: fn(
    'edit_file',
    'Edit an existing text file by exact string replacement. Each old_text must match the current file exactly (including whitespace/indentation) and be unique unless replace_all is true. Several edits are applied in order and atomically (all or nothing). Use read_file first if unsure of the exact current text.',
    {
      path: { type: 'string' },
      edits: {
        type: 'array',
        description: 'List of replacements',
        items: {
          type: 'object',
          properties: {
            old_text: { type: 'string', description: 'Exact text to find (include enough surrounding lines to be unique)' },
            new_text: { type: 'string', description: 'Replacement text' },
            replace_all: { type: 'boolean', description: 'Replace every occurrence (default false)' },
          },
          required: ['old_text', 'new_text'],
        },
      },
    },
    ['path', 'edits'],
  ),
  read_file: fn(
    'read_file',
    'Read a file from the project workspace. For long files you can read a line range.',
    {
      path: { type: 'string' },
      start_line: { type: 'integer', description: '1-based first line (optional)' },
      end_line: { type: 'integer', description: '1-based last line, inclusive (optional)' },
    },
    ['path'],
  ),
  list_files: fn('list_files', 'List all files in the project workspace with sizes and line counts.', {}),
  delete_file: fn('delete_file', 'Delete a file, or a whole folder (all files under that path).', { path: { type: 'string' } }, ['path']),
  move_file: fn(
    'move_file',
    'Rename or move a file or folder inside the workspace.',
    { from: { type: 'string' }, to: { type: 'string' } },
    ['from', 'to'],
  ),
  run_python: fn(
    'run_python',
    'Run Python 3.14 code (Pyodide/WebAssembly in the user\'s browser; works only while the user has this chat open). The current directory is the project workspace: read files with open("path"), and files you write there are saved back to the workspace (binary like PNG/ZIP supported). numpy, pandas, matplotlib (save figures with plt.savefig), Pillow, scipy, sympy, etc. load automatically on import; other pure-Python packages: `import micropip; await micropip.install("name")` (top-level await works). No subprocess, no sockets, no input(). Print results with print(). The value of the last expression is also returned.',
    {
      code: { type: 'string', description: 'Python source code' },
      timeout_sec: { type: 'integer', description: 'Max run time in seconds (default 120, max 600)' },
    },
    ['code'],
  ),
  run_javascript: fn(
    'run_javascript',
    'Run JavaScript in an isolated Web Worker in the user\'s browser (works only while the user has this chat open; no DOM, no Node.js APIs). The code is the body of an async function: top-level await and `return value` work. Use console.log for output. `FILES` is an object {path: textContent} of the workspace text files, and `writeFile(path, stringOrUint8Array)` saves a file to the workspace. ES module imports must be dynamic: `await import("https://esm.sh/pkg")`.',
    {
      code: { type: 'string' },
      timeout_sec: { type: 'integer', description: 'default 30, max 300' },
    },
    ['code'],
  ),
  check_html: fn(
    'check_html',
    'Render an HTML file from the workspace (with its CSS/JS/images) in the preview panel that the user can see (works only while the user has this chat open), wait, and return the browser console output and errors. Use it to verify web pages and games after writing them.',
    {
      path: { type: 'string', description: 'HTML file path (default "index.html")' },
      wait_ms: { type: 'integer', description: 'How long to wait after load for logs (default 2500)' },
    },
  ),
  fetch_url: fn(
    'fetch_url',
    'Fetch a web page or file over HTTP(S) and return its text (HTML is converted to readable Markdown), up to 25000 characters per call. Use it to read documentation, check latest library/mod versions (e.g. https://meta.fabricmc.net/v2/versions), or read raw files. Fetch only the pages you really need: every result stays in the conversation and makes later steps slower.',
    {
      url: { type: 'string' },
      raw: { type: 'boolean', description: 'Return raw text instead of converting HTML (for JSON/code/XML)' },
      offset: { type: 'integer', description: 'Character offset to continue reading a long page (from the previous result)' },
    },
    ['url'],
  ),
  web_search: fn(
    'web_search',
    'Search the web and return the top results (title, URL, snippet). Then use fetch_url to read the best results.',
    { query: { type: 'string' } },
    ['query'],
  ),
  build_project: fn(
    'build_project',
    'Run a REAL build on a fresh Ubuntu machine (GitHub Actions) with all workspace files, and return the build log. Preinstalled: JDK (any version via java_version: 8/11/17/21/25), Gradle (any version via gradle_version), Maven (mvn), Ant, Node.js + npm/yarn/pnpm, Python + pip, Go, Rust (cargo), .NET (dotnet), gcc/clang/cmake/make, PHP, Ruby. Build outputs matching `artifacts` are downloaded into the workspace under build-output/. Takes 1-6 minutes. Use it for Minecraft mods (Fabric/Forge/NeoForge Gradle projects), plugins (Paper/Spigot with Gradle or Maven), Java/Kotlin, C/C++, Rust, Go, .NET, or any project you need to compile. If it fails, read the log, fix the code and build again.',
    {
      command: {
        type: 'string',
        description:
          'Shell command, e.g. "gradle build --no-daemon", "./gradlew build" (only if gradle-wrapper.jar exists), "mvn -B package", "npm ci && npm run build", "cargo build --release", "cmake -B out && cmake --build out", "dotnet publish -c Release"',
      },
      java_version: { type: 'string', description: 'JDK version, e.g. "21" (MC 1.20.5-1.21.x) or "25" (MC 26.x), "17" (MC 1.18-1.20.4), "8" (old Forge). Default 21' },
      gradle_version: { type: 'string', description: 'Gradle version to install, e.g. "9.2.1". Leave empty to use the project wrapper or the preinstalled Gradle' },
      node_version: { type: 'string', description: 'Node.js version to install, e.g. "22". Leave empty for the preinstalled one' },
      python_version: { type: 'string', description: 'Python version to install, e.g. "3.13". Leave empty for the preinstalled one' },
      artifacts: { type: 'string', description: 'Output files to bring back, glob(s) relative to workdir, comma-separated (default "build/libs/*.jar"; Maven: "target/*.jar")' },
      workdir: { type: 'string', description: 'Subfolder to run in (default ".")' },
    },
    ['command'],
  ),
};

// 사용자 기기(브라우저)에서만 돌 수 있는 도구
export const DEVICE_TOOLS = new Set(['run_python', 'run_javascript', 'check_html']);

export function toolsFor({ agent, webTools, githubConfigured }) {
  if (!agent) return [];
  const names = ['write_file', 'edit_file', 'read_file', 'list_files', 'delete_file', 'move_file', 'run_python', 'run_javascript', 'check_html'];
  if (webTools) names.push('fetch_url', 'web_search');
  if (githubConfigured) names.push('build_project');
  return names.map((n) => TOOL_DEFS[n]);
}
