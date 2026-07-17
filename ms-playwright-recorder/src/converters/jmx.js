/**
 * 将 HAR 转换为基础 JMeter JMX，可导入 MeterSphere 接口/性能测试。
 * @param {object} har
 * @param {{ name?: string }} [options]
 */
export function harToJmx(har, options = {}) {
  const name = escapeXml(options.name || 'MeterSphere Playwright Recording');
  const samplers = (har.log.entries || [])
    .map((entry, index) => toHttpSampler(entry, index))
    .filter(Boolean)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<jmeterTestPlan version="1.2" properties="5.0" jmeter="5.6.3">
  <hashTree>
    <TestPlan guiclass="TestPlanGui" testclass="TestPlan" testname="${name}" enabled="true">
      <stringProp name="TestPlan.comments">Exported from ms-playwright-recorder for MeterSphere 3.6.7</stringProp>
      <boolProp name="TestPlan.functional_mode">false</boolProp>
      <boolProp name="TestPlan.serialize_threadgroups">false</boolProp>
      <elementProp name="TestPlan.user_defined_variables" elementType="Arguments" guiclass="ArgumentsPanel" testclass="Arguments" testname="User Defined Variables" enabled="true">
        <collectionProp name="Arguments.arguments"/>
      </elementProp>
    </TestPlan>
    <hashTree>
      <ThreadGroup guiclass="ThreadGroupGui" testclass="ThreadGroup" testname="Thread Group" enabled="true">
        <stringProp name="ThreadGroup.on_sample_error">continue</stringProp>
        <elementProp name="ThreadGroup.main_controller" elementType="LoopController" guiclass="LoopControlPanel" testclass="LoopController" testname="Loop Controller" enabled="true">
          <boolProp name="LoopController.continue_forever">false</boolProp>
          <stringProp name="LoopController.loops">1</stringProp>
        </elementProp>
        <stringProp name="ThreadGroup.num_threads">1</stringProp>
        <stringProp name="ThreadGroup.ramp_time">1</stringProp>
      </ThreadGroup>
      <hashTree>
${samplers}
      </hashTree>
    </hashTree>
  </hashTree>
</jmeterTestPlan>
`;
}

/**
 * @param {object} entry
 * @param {number} index
 */
function toHttpSampler(entry, index) {
  const request = entry?.request;
  if (!request?.url) return '';

  let parsed;
  try {
    parsed = new URL(request.url);
  } catch {
    return '';
  }

  const method = escapeXml((request.method || 'GET').toUpperCase());
  const pathWithQuery = escapeXml(`${parsed.pathname}${parsed.search}`);
  const domain = escapeXml(parsed.hostname);
  const port = escapeXml(parsed.port || (parsed.protocol === 'https:' ? '443' : '80'));
  const protocol = escapeXml(parsed.protocol.replace(':', ''));
  const samplerName = escapeXml(`${method} ${parsed.pathname || '/'} (${index + 1})`);
  const body = extractBody(request);
  const headerXml = (request.headers || [])
    .filter((header) => header?.name && !header.name.startsWith(':'))
    .filter((header) => !['content-length', 'host'].includes(header.name.toLowerCase()))
    .map(
      (header) => `            <elementProp name="" elementType="Header">
              <stringProp name="Header.name">${escapeXml(header.name)}</stringProp>
              <stringProp name="Header.value">${escapeXml(header.value ?? '')}</stringProp>
            </elementProp>`,
    )
    .join('\n');

  const bodyXml = body
    ? `        <boolProp name="HTTPSampler.postBodyRaw">true</boolProp>
        <elementProp name="HTTPsampler.Arguments" elementType="Arguments">
          <collectionProp name="Arguments.arguments">
            <elementProp name="" elementType="HTTPArgument">
              <boolProp name="HTTPArgument.always_encode">false</boolProp>
              <stringProp name="Argument.value">${escapeXml(body)}</stringProp>
              <stringProp name="Argument.metadata">=</stringProp>
            </elementProp>
          </collectionProp>
        </elementProp>`
    : `        <elementProp name="HTTPsampler.Arguments" elementType="Arguments" guiclass="HTTPArgumentsPanel" testclass="Arguments" testname="User Defined Variables" enabled="true">
          <collectionProp name="Arguments.arguments"/>
        </elementProp>`;

  return `        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="${samplerName}" enabled="true">
${bodyXml}
          <stringProp name="HTTPSampler.domain">${domain}</stringProp>
          <stringProp name="HTTPSampler.port">${port}</stringProp>
          <stringProp name="HTTPSampler.protocol">${protocol}</stringProp>
          <stringProp name="HTTPSampler.contentEncoding"></stringProp>
          <stringProp name="HTTPSampler.path">${pathWithQuery}</stringProp>
          <stringProp name="HTTPSampler.method">${method}</stringProp>
          <boolProp name="HTTPSampler.follow_redirects">true</boolProp>
          <boolProp name="HTTPSampler.auto_redirects">false</boolProp>
          <boolProp name="HTTPSampler.use_keepalive">true</boolProp>
          <boolProp name="HTTPSampler.DO_MULTIPART_POST">false</boolProp>
        </HTTPSamplerProxy>
        <hashTree>
          <HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname="HTTP Header Manager" enabled="true">
            <collectionProp name="HeaderManager.headers">
${headerXml}
            </collectionProp>
          </HeaderManager>
          <hashTree/>
        </hashTree>`;
}

/**
 * @param {object} request
 */
function extractBody(request) {
  const postData = request.postData;
  if (!postData) return '';
  if (typeof postData === 'string') return postData;
  if (typeof postData.text === 'string') return postData.text;
  return '';
}

/**
 * @param {string} value
 */
function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
