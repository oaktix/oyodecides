/** Streamed because a response sent in one piece has a small size limit on Vercel. */
export function streamOf(chunks: Iterable<Buffer> | AsyncIterable<Buffer>): ReadableStream<Uint8Array> {
  const source = (async function* () {
    yield* chunks;
  })();
  return new ReadableStream({
    async pull(controller) {
      const { value, done } = await source.next();
      if (done) controller.close();
      else controller.enqueue(new Uint8Array(value));
    },
  });
}

const TYPES = {
  pdf: 'application/pdf',
  zip: 'application/zip',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

export function fileResponse(
  body: Buffer | AsyncIterable<Buffer>,
  name: string,
  headers: Record<string, string>,
): Response {
  const type = TYPES[name.split('.').pop() as keyof typeof TYPES];
  return new Response(streamOf(Buffer.isBuffer(body) ? [body] : body), {
    headers: { ...headers, 'Content-Type': type, 'Content-Disposition': `attachment; filename="${name}"` },
  });
}
