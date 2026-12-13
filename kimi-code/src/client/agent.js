// 에이전트 반복: 모델에게 묻기 → 도구 실행 → 결과 돌려주기 → … → 답 끝
import { api, ApiError, BASE } from './api.js';
import { estimateCost, findModel } from './models.js';
import { buildApiMessages, systemPrompt } from './prompt.js';
import { ChatAccumulator, parseToolArgs } from './sse.js';
import { emit, saveNow, scheduleSave, state, touch, uid } from './store.js';
import { executeTool, toolsFor } from './tools.js';

let previewHandler = null;
/** 화면이 미리보기 함수를 알려 줍니다: (path, waitMs) => Promise<logs[]> */
export function setPreviewHandler(fn) {
  previewHandler = fn;
}

export async function streamChat(body, { signal, onEvent }) {
  const res = await fetch(BASE + 'api/chat', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', 'x-kimi': '1' },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    let data = null;
    try {
      data = await res.json();
    } catch {}
    throw new ApiError(data?.error || `요청 실패 (${res.status})`, res.status, data);
  }
  const meta = { provider: res.headers.get('x-kimi-provider') || '', model: res.headers.get('x-kimi-model') || '' };
  onEvent({ type: 'meta', ...meta });
  const acc = new ChatAccumulator(onEvent);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let aborted = false;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      acc.push(dec.decode(value, { stream: true }));
    }
    acc.push(dec.decode());
  } catch (e) {
    if (signal?.aborted) aborted = true;
    else {
      const out = acc.end();
      if (out.content || out.tool_calls.length) return { ...out, meta, aborted: false, cut: String(e?.message || e) };
      throw new Error('응답이 중간에 끊겼어요: ' + (e?.message || e));
    }
  }
  return { ...acc.end(), meta, aborted };
}

export function isRunning(conv) {
  return state.running?.convId === conv?.id;
}

export function stopRun() {
  state.running?.controller.abort();
}

/** 대화의 마지막 사용자 메시지에 대해 에이전트를 돌립니다. */
export async function runAgent(conv) {
  if (state.running) throw new Error('이미 실행 중이에요.');
  const controller = new AbortController();
  state.running = { convId: conv.id, controller };
  emit('running', state.running);

  const prefs = state.prefs;
  const model = findModel(conv.model || prefs.model);
  const githubConfigured = !!state.settings?.github?.configured;
  const opts = { agent: prefs.agent, webTools: prefs.webTools, githubConfigured };
  const tools = toolsFor(opts);
  const sys = systemPrompt({ ...opts, customInstructions: prefs.customInstructions });
  const reasoning = prefs.reasoning?.[model.id] || model.defaultReasoning;
  const maxSteps = Math.max(1, Number(prefs.maxSteps) || 60);
  const firstTurn = conv.messages.filter((m) => m.role === 'user').length === 1;

  let steps = 0;
  try {
    for (;;) {
      if (steps >= maxSteps) {
        conv.messages.push({
          id: uid(),
          role: 'assistant',
          content: `_(한 번에 쓸 수 있는 단계 수 ${maxSteps}번을 다 써서 멈췄어요. "계속"이라고 보내면 이어서 해요. 설정에서 단계 수를 늘릴 수 있어요.)_`,
          meta: { notice: true },
        });
        emit('conv-rerender', conv);
        break;
      }
      steps++;
      const messages = buildApiMessages(conv, model, sys);
      const msg = { id: uid(), role: 'assistant', content: '', reasoning: '', tool_calls: [], meta: { model: model.id, started: Date.now() }, streaming: true };
      conv.messages.push(msg);
      emit('message-added', { conv, msg });

      let result;
      try {
        result = await streamChat(
          { model: model.id, messages, tools: tools.length ? tools : undefined, reasoning, max_tokens: model.maxOut },
          {
            signal: controller.signal,
            onEvent: (ev) => {
              if (ev.type === 'think') msg.reasoning += ev.text;
              else if (ev.type === 'text') msg.content += ev.text;
              else if (ev.type === 'tool') msg.tool_calls[ev.index] = { ...ev.call, function: { ...ev.call.function } };
              else if (ev.type === 'meta') {
                msg.meta.provider = ev.provider;
                msg.meta.providerModel = ev.model;
                if (!msg.meta.firstToken) msg.meta.firstToken = 0;
              }
              if ((ev.type === 'think' || ev.type === 'text') && !msg.meta.firstToken) msg.meta.firstToken = Date.now() - msg.meta.started;
              emit('message-delta', { conv, msg, ev });
            },
          },
        );
      } catch (e) {
        msg.streaming = false;
        if (controller.signal.aborted) {
          msg.meta.stopped = true;
          if (!msg.content && !msg.reasoning) conv.messages.splice(conv.messages.indexOf(msg), 1);
          emit('conv-rerender', conv);
          break;
        }
        msg.error = e.message;
        msg.errorData = e.data || null;
        msg.tool_calls = [];
        emit('message-updated', { conv, msg });
        break;
      }

      msg.content = result.content;
      msg.reasoning = result.reasoning;
      msg.tool_calls = result.tool_calls;
      msg.streaming = false;
      Object.assign(msg.meta, {
        finish: result.finish,
        usage: result.usage,
        provider: result.meta.provider,
        providerModel: result.meta.model,
        ms: Date.now() - msg.meta.started,
      });
      if (!msg.tool_calls.length) delete msg.tool_calls;
      if (result.usage) {
        conv.usage.prompt += result.usage.prompt_tokens || 0;
        conv.usage.completion += result.usage.completion_tokens || 0;
        const cost = estimateCost(model, result.usage);
        if (cost) conv.usage.usd += cost.usd;
      }
      if (result.cut) msg.error = '응답이 중간에 끊겼어요: ' + result.cut;
      if (result.error) msg.error = result.error;
      if (result.aborted) msg.meta.stopped = true;
      emit('message-updated', { conv, msg });

      if (result.aborted || result.error) break;
      if (!msg.tool_calls?.length) {
        if (result.finish === 'length') msg.meta.truncated = true;
        if (!msg.content && !result.cut) msg.meta.empty = true;
        emit('message-updated', { conv, msg });
        break;
      }

      // 도구 실행
      for (const tc of msg.tool_calls) {
        const toolMsg = { id: uid(), role: 'tool', tool_call_id: tc.id, name: tc.function.name, content: '', status: 'running', output: '', statusText: '' };
        conv.messages.push(toolMsg);
        emit('message-added', { conv, msg: toolMsg });
        if (controller.signal.aborted) {
          toolMsg.status = 'error';
          toolMsg.content = '(사용자가 멈춰서 실행하지 않았어요)';
          toolMsg.summary = '실행 안 함';
          emit('message-updated', { conv, msg: toolMsg });
          continue;
        }
        let args;
        try {
          args = parseToolArgs(tc.function.arguments);
        } catch (e) {
          toolMsg.status = 'error';
          toolMsg.content =
            'Error: ' +
            e.message +
            (result.finish === 'length'
              ? ' The response hit the output length limit, so the arguments were cut off. Split big files into several smaller files (or write the first part, then add the rest with edit_file).'
              : '');
          toolMsg.summary = '인자 오류';
          emit('message-updated', { conv, msg: toolMsg });
          continue;
        }
        try {
          const r = await executeTool(tc.function.name, args, {
            conv,
            signal: controller.signal,
            preview: previewHandler,
            onOutput: (stream, text) => {
              toolMsg.output += text;
              if (toolMsg.output.length > 200000) toolMsg.output = toolMsg.output.slice(-150000);
              emit('tool-output', { conv, msg: toolMsg, stream, text });
            },
            onStatus: (text) => {
              toolMsg.statusText = text;
              emit('message-updated', { conv, msg: toolMsg });
            },
          });
          toolMsg.content = r.content;
          toolMsg.status = r.ok ? 'ok' : 'error';
          toolMsg.summary = r.summary || '';
          if (r.files?.length) toolMsg.files = r.files;
        } catch (e) {
          toolMsg.status = 'error';
          toolMsg.content = 'Error: ' + (e?.message || e);
          toolMsg.summary = String(e?.message || e).slice(0, 120);
        }
        toolMsg.statusText = '';
        emit('message-updated', { conv, msg: toolMsg });
      }
      if (steps % 8 === 0) saveNow(conv);
      else scheduleSave(conv, 60000);
      if (controller.signal.aborted) break;
    }
  } finally {
    state.running = null;
    emit('running', null);
    touch(conv);
    if (firstTurn && prefs.autoTitle && (!conv.title || conv.title === '새 대화')) await autoTitle(conv);
    await saveNow(conv);
    emit('conv-meta', conv);
  }
}

async function autoTitle(conv) {
  const first = conv.messages.find((m) => m.role === 'user');
  const fallback = (first?.content || '새 대화').replace(/\s+/g, ' ').slice(0, 30);
  try {
    const { title } = await api('title', { method: 'POST', body: { text: first?.content || '' } });
    conv.title = title || fallback;
  } catch {
    conv.title = fallback;
  }
}
