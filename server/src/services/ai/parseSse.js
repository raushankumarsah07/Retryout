/** Read a fetch Response body as Server-Sent Events. */
export async function* readSSE(response, signal) {
  const reader = response.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for (;;) {
      if (signal?.aborted) break;
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let split;
      while ((split = buffer.indexOf('\n\n')) !== -1) {
        const raw = buffer.slice(0, split);
        buffer = buffer.slice(split + 2);
        let event = 'message';
        const dataLines = [];
        for (const line of raw.split('\n')) {
          if (!line || line.startsWith(':')) continue;
          if (line.startsWith('event:')) event = line.slice(6).trim();
          else if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''));
        }
        if (dataLines.length) yield { event, data: dataLines.join('\n') };
      }
    }
  } finally {
    reader.releaseLock?.();
  }
}

/** Yield a finished reply in small pieces so the widget still "types". */
export async function* chunkText(text, signal) {
  const size = 28;
  for (let i = 0; i < text.length; i += size) {
    if (signal?.aborted) return;
    yield text.slice(i, i + size);
    await new Promise((resolve) => setTimeout(resolve, 16));
  }
}
