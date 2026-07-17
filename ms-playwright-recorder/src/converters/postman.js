/**
 * 将 HAR 转换为 Postman Collection v2.1，可直接导入 MeterSphere 3.6.7。
 * @param {object} har
 * @param {{ name?: string }} [options]
 */
export function harToPostman(har, options = {}) {
  const name = options.name || har?.log?.creator?.name || 'MeterSphere Playwright Recording';
  const items = [];

  for (const entry of har.log.entries || []) {
    const request = entry.request;
    if (!request?.url) continue;

    let parsed;
    try {
      parsed = new URL(request.url);
    } catch {
      continue;
    }

    const headers = (request.headers || [])
      .filter((header) => header?.name && !header.name.startsWith(':'))
      .map((header) => ({
        key: header.name,
        value: header.value ?? '',
        type: 'text',
      }));

    const query = [...parsed.searchParams.entries()].map(([key, value]) => ({
      key,
      value,
    }));

    /** @type {any} */
    const postmanRequest = {
      method: (request.method || 'GET').toUpperCase(),
      header: headers,
      url: {
        raw: request.url,
        protocol: parsed.protocol.replace(':', ''),
        host: parsed.hostname.split('.'),
        port: parsed.port || undefined,
        path: parsed.pathname.split('/').filter(Boolean),
        query: query.length ? query : undefined,
      },
    };

    const bodyText = extractRequestBody(request);
    if (bodyText != null) {
      const mime = getHeaderValue(request.headers, 'content-type') || '';
      if (mime.includes('application/x-www-form-urlencoded')) {
        postmanRequest.body = {
          mode: 'urlencoded',
          urlencoded: parseUrlEncoded(bodyText),
        };
      } else if (mime.includes('multipart/form-data')) {
        postmanRequest.body = {
          mode: 'raw',
          raw: bodyText,
          options: { raw: { language: 'text' } },
        };
      } else {
        const language = mime.includes('json') ? 'json' : mime.includes('xml') ? 'xml' : 'text';
        postmanRequest.body = {
          mode: 'raw',
          raw: bodyText,
          options: { raw: { language } },
        };
      }
    }

    items.push({
      name: `${postmanRequest.method} ${parsed.pathname || '/'}`,
      request: postmanRequest,
      response: [],
    });
  }

  return {
    info: {
      name,
      description: 'Exported from ms-playwright-recorder for MeterSphere 3.6.7',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    item: items,
  };
}

/**
 * @param {object} request
 */
function extractRequestBody(request) {
  const postData = request.postData;
  if (!postData) return null;
  if (typeof postData === 'string') return postData;
  if (typeof postData.text === 'string') return postData.text;
  return null;
}

/**
 * @param {Array<{name:string,value?:string}>|undefined} headers
 * @param {string} name
 */
function getHeaderValue(headers, name) {
  const found = (headers || []).find(
    (header) => header.name?.toLowerCase() === name.toLowerCase(),
  );
  return found?.value || '';
}

/**
 * @param {string} text
 */
function parseUrlEncoded(text) {
  const params = new URLSearchParams(text);
  return [...params.entries()].map(([key, value]) => ({ key, value }));
}
