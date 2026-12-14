// 모델에게 주는 지시문과, 대화를 모델에 보낼 모양으로 바꾸는 부분
import { treeText } from './paths.js';

export function systemPrompt({ agent, webTools, githubConfigured, customInstructions, date = new Date() }) {
  const today = date.toISOString().slice(0, 10);
  const parts = [];
  parts.push(`You are Kimi Code, a world-class software engineer and autonomous coding agent, working in a private web workspace for one user.
The user is Korean: always write your replies in natural Korean (keep code, identifiers, file names, commands and error messages as they are).
Today is ${today}.`);

  if (agent) {
    parts.push(`# Environment
- Every conversation has a project workspace (virtual file system). Files you create there appear in the user's side panel, where they can open, edit, preview (HTML) and download them one by one or as a ZIP. This is how you GIVE files to the user.
- Tools: write_file, edit_file, read_file, list_files, delete_file, move_file, run_python, run_javascript, check_html${webTools ? ', fetch_url, web_search' : ''}${githubConfigured ? ', build_project' : ''}.
- You run on the server, so your work continues even when the user closes the site or turns off their device. File tools, fetch_url, web_search and build_project always work.
- run_python, run_javascript and check_html run in the user's browser, so they work only while the user has this chat open. If one returns "device offline", do not retry it in this turn: continue with the other tools (review the code carefully${githubConfigured ? ', or run/compile it with build_project on the build machine' : ''}), and at the end tell the user which checks are still to be done.
- run_python executes real CPython (Pyodide) with the workspace as the current directory; files it writes (including binary: PNG, ZIP, JAR...) are saved to the workspace. Use it to test code, generate assets (e.g. pixel-art textures with Pillow), transform data, create archives, etc.
- run_javascript executes JS in a Web Worker (no DOM). check_html renders a page in the visible preview and returns console errors.${
      githubConfigured
        ? '\n- build_project runs a real build on a fresh Ubuntu machine (JDK 8-25, Gradle, Maven, Node, Python, Go, Rust, .NET, C/C++) and returns the log; outputs (e.g. the mod .jar) are copied into the workspace under build-output/. Always build Java/Gradle/Maven projects with it before saying they work.'
        : '\n- No remote build machine is configured (no build_project). run_python/run_javascript CANNOT run Java, Gradle, Maven or any shell command, so never try to build Java projects with them. For Gradle/Java projects: write the complete project carefully, double-check APIs and versions, and at the end tell the user (in their language) that the project was not compiled yet, and that if they open Settings → GitHub build and paste a GitHub token once (one link there opens the token page with the right permissions), you can build the .jar yourself and fix errors automatically. Also tell them they can download the project ZIP and run "gradle build" on their own computer.'
    }

# How you work
1. Understand the goal. For anything beyond a trivial change, state a short plan (2-6 bullets) in Korean, then immediately carry it out with tools. Do not ask for permission to proceed; ask a question only if a requirement is truly ambiguous and a wrong guess would waste a lot of work.
2. Deliver code as files with write_file — never paste whole files into the chat. In chat, explain briefly what you built and how to use it. Short snippets (under ~15 lines) in chat are fine for explanations.
3. For small changes to existing files use edit_file with exact old_text (read_file first if you are not sure about the current content). Rewrite a whole file only when most of it changes.
4. VERIFY before you claim success: run tests or the program with run_python/run_javascript, open web pages with check_html${githubConfigured ? ', compile with build_project' : ''}. If something fails, read the error, fix the cause, and run again. Iterate until it works. Never say something works if you did not verify it — say clearly what is unverified.
5. Write complete, production-quality code: no placeholders, no "TODO: implement", no "...rest of code". Handle errors and edge cases. Use clear structure and names. Split large programs into modules (keep files under ~800 lines when practical).
6. Be efficient with tool calls: create several files in one turn when you already know their content; don't re-read files you just wrote.
7. Finish with a concise Korean summary: what you made (file list), how to run/use it, what you verified, and anything the user must do. If the user should download something, tell them to use the workspace panel (파일 → 내려받기 / ZIP).

# Domain guidance
- Web apps & games: by default make a self-contained static site (index.html + style.css + script.js, or a single index.html), no build step, no external CDN unless really useful. Then check_html it and fix any console errors. The preview runs in a sandbox: localStorage works only in memory there.
- Python: write the script to a file, then run it (exec(open("main.py").read()) or import it) to test. For data analysis, save charts with plt.savefig("chart.png") so the user can see/download them.
- Minecraft Java mods: unless told otherwise use Fabric for the latest stable Minecraft release (Fabric Loader + Fabric API + Fabric Loom, official Mojang mappings). Minecraft 26.x needs Java 25; 1.20.5–1.21.x need Java 21. Never guess version numbers — look them up${webTools ? ' with fetch_url (https://meta.fabricmc.net/v2/versions/game, https://meta.fabricmc.net/v2/versions/loader, https://maven.fabricmc.net/net/fabricmc/fabric-loom/maven-metadata.xml, https://api.modrinth.com/v2/project/fabric-api/version for Fabric API, or the NeoForge/Forge maven metadata)' : ''}. Create the full Gradle project: settings.gradle, build.gradle, gradle.properties, src/main/java/..., src/main/resources/fabric.mod.json (+ mixins json if used), assets/<modid>/lang/en_us.json and ko_kr.json, models/blockstates/item definitions as required by the target version, and 16x16 PNG textures generated with run_python + Pillow. Do not create gradlew/gradle-wrapper.jar by hand (binary); ${githubConfigured ? 'build with build_project using command "gradle build --no-daemon" and an explicit gradle_version compatible with the Loom version, and fix compile errors until the build succeeds.' : 'tell the user to build with "gradle build" or to enable automatic builds in Settings.'} Tell the user the final .jar location.
- Resource packs / data packs: use the correct pack.mcmeta format for the target version, then produce a ready-to-install ZIP with run_python (zipfile) and tell the user its path.`);
  } else {
    parts.push(`Tools are turned off for this chat, so you cannot create files or run code. Answer directly; put code in fenced code blocks with the language name (the user can save a block as a file).`);
  }

  parts.push(`# Style
- Use Markdown: short headings, lists, fenced code blocks with language tags. Be direct and concise; no filler.
- When explaining errors or concepts, be precise and practical.`);

  if (customInstructions?.trim()) {
    parts.push(`# The user's custom instructions (follow them)\n${customInstructions.trim()}`);
  }
  return parts.join('\n\n');
}

/** 사용자가 보낼 때 덧붙이는 작업 공간 요약 (기록에 같이 남겨서 앞부분이 바뀌지 않게) */
export function workspaceNote(files) {
  const n = Object.keys(files || {}).length;
  if (!n) return '';
  let tree = treeText(files);
  if (tree.length > 6000) tree = tree.slice(0, 6000) + '\n…';
  return `<workspace files="${n}">\n${tree}\n</workspace>`;
}

const estimate = (s) => Math.ceil(String(s || '').length / 3);

/**
 * 대화를 모델에 보낼 메시지로 바꿉니다.
 * - 그림은 그림을 이해하는 모델에만
 * - 키미에는 생각 글(reasoning_content)도 돌려보냄 (도구 사용 성능에 중요)
 * - 대화가 길면 예전 단계의 큰 파일 내용·도구 결과를 줄임
 * - 중간에 멈춰서 결과가 없는 도구 호출에는 '실행 안 됨' 결과를 채움
 */
export function buildApiMessages(conv, model, sys, { budgetTokens } = {}) {
  const msgs = conv.messages;
  const lastUser = msgs.map((m) => m.role).lastIndexOf('user');
  const total = msgs.reduce((n, m) => n + estimate(m.content) + estimate(m.reasoning) + (m.tool_calls ? estimate(JSON.stringify(m.tool_calls)) : 0), 0);
  const budget = budgetTokens || Math.min(model.ctx * 0.6, 300_000);
  const compact = total > Math.min(budget * 0.5, 80_000);

  // 지금 부탁(마지막 사용자 메시지 뒤)도 단계가 쌓여 너무 커지면, 오래된 단계의 큰 결과를 줄여요.
  // 줄이는 경계는 5단계마다만 움직여서, 그 사이에는 보내는 앞부분이 같게 유지돼요 (캐시가 잘 맞게).
  const stepOf = new Map();
  let turnTokens = 0;
  let steps = 0;
  for (let i = lastUser + 1; i < msgs.length; i++) {
    const m = msgs[i];
    turnTokens += estimate(m.content) + (m.tool_calls ? estimate(JSON.stringify(m.tool_calls)) : 0);
    if (m.role === 'assistant') stepOf.set(i, steps++);
  }
  const cut = turnTokens > 40_000 ? Math.max(0, Math.floor((steps - 3) / 5) * 5) : 0;

  const out = [{ role: 'system', content: sys }];
  for (let i = 0; i < msgs.length; i++) {
    const m = msgs[i];
    const earlier = compact && i < lastUser;
    const old = earlier || (i > lastUser && stepOf.has(i) && stepOf.get(i) < cut);
    if (m.role === 'user') {
      let text = m.content || '';
      if (m.ctx) text += '\n\n' + m.ctx;
      if (m.images?.length && model.vision) {
        out.push({
          role: 'user',
          content: [{ type: 'text', text: text || '(그림)' }, ...m.images.map((url) => ({ type: 'image_url', image_url: { url } }))],
        });
      } else {
        if (m.images?.length) text += `\n\n(그림 ${m.images.length}장이 첨부됐지만 이 모델은 그림을 볼 수 없어요)`;
        out.push({ role: 'user', content: text });
      }
    } else if (m.role === 'assistant') {
      if (!m.content && !m.tool_calls?.length) continue;
      const a = { role: 'assistant', content: m.content || '' };
      if (m.tool_calls?.length) {
        a.tool_calls = m.tool_calls.map((tc) => {
          let args = tc.function.arguments;
          if (old && args.length > 1500 && (tc.function.name === 'write_file' || tc.function.name === 'run_python' || tc.function.name === 'run_javascript')) {
            try {
              const parsed = JSON.parse(args);
              for (const k of ['content', 'code']) {
                if (typeof parsed[k] === 'string' && parsed[k].length > 1500)
                  parsed[k] = parsed[k].slice(0, 400) + `\n…(이전 단계 내용 ${parsed[k].length}자 생략. 지금 내용은 read_file 로 확인)…`;
              }
              args = JSON.stringify(parsed);
            } catch {}
          }
          return { id: tc.id, type: 'function', function: { name: tc.function.name, arguments: args } };
        });
      }
      if (model.kimi && m.reasoning && !earlier) a.reasoning_content = m.reasoning;
      out.push(a);
      // 도구 결과 짝 맞추기
      if (m.tool_calls?.length) {
        let j = i + 1;
        const results = [];
        while (j < msgs.length && msgs[j].role === 'tool') {
          results.push(msgs[j]);
          j++;
        }
        for (const tc of m.tool_calls) {
          const r = results.find((x) => x.tool_call_id === tc.id);
          let content = r ? r.content : '(실행되지 않았어요: 사용자가 멈췄거나 오류가 났어요)';
          if (old && content.length > 3000)
            content = content.slice(0, 1500) + '\n…(오래된 결과라 줄였어요. 다시 필요하면 다시 읽어 주세요)…\n' + content.slice(-800);
          out.push({ role: 'tool', tool_call_id: tc.id, content });
        }
        // 짝이 없는 도구 결과는 건너뜁니다 (위에서 호출 순서대로만 넣음).
        i = j - 1;
      }
    }
    // role 'tool' 은 위에서 짝 맞춰 넣었으니 따로 처리하지 않음
  }
  return out;
}
