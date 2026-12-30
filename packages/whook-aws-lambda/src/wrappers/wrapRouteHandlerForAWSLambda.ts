import { autoService } from 'knifecycle';
import bytes from 'bytes';
import { YHTTPError } from 'yhttperror';
import { printStackTrace, YError } from 'yerror';
import {
  SEARCH_SEPARATOR,
  DEFAULT_COERCION_OPTIONS,
  DEFAULT_BUFFER_LIMIT,
  DEFAULT_PARSERS,
  DEFAULT_STRINGIFIERS,
  DEFAULT_DECODERS,
  DEFAULT_ENCODERS,
  extractOperationSecurityParameters,
  prepareBodyValidator,
  extractBodySpec,
  extractResponseSpec,
  checkResponseCharset,
  checkResponseMediaType,
  executeHandler,
  extractProduceableMediaTypes,
  extractConsumableMediaTypes,
  getBody,
  sendBody,
  pickAllHeaderValues,
  noop,
  lowerCaseHeaders,
  resolveParameters,
  createParametersValidators,
  pickFirstHeaderValue,
  type WhookRequest,
  type WhookResponse,
  type WhookRouteHandler,
  type WhookObfuscatorService,
  type WhookMainDefinition,
  type WhookAPMService,
  type WhookRouteHandlerWrapper,
  type WhookErrorHandler,
  type WhookRequestBody,
  type WhookRouteHandlerParameters,
  type WhookOpenAPI,
  type WhookSchemaValidatorsService,
  type WhookCoercionOptions,
  type WhookHTTPRouterDescriptor,
  DEFAULT_RESPONSE_BODY_SPEC,
  type WhookResponseBodySpec,
  type WhookDecoders,
  type WhookEncoders,
  type WhookParsers,
  type WhookStringifiers,
  type WhookRouteDefinition,
} from '@whook/whook';
import stream from 'node:stream';
import qs from 'qs';
import { type TimeService, type LogService } from 'common-services';
import {
  ensureResolvedObject,
  type OpenAPIReference,
  type OpenAPIExtension,
  type OpenAPIResponse,
} from 'ya-open-api-types';
import { type Readable } from 'node:stream';
import {
  type APIGatewayProxyEvent,
  type APIGatewayProxyResult,
  type ALBEvent,
  type ALBResult,
  type CloudFrontHeaders,
  type CloudFrontRequestEvent,
  type CloudFrontResultResponse,
} from 'aws-lambda';
import { type AppEnvVars } from 'application-services';
import { type ExpressiveJSONSchema } from 'ya-json-schema-types';
import { type JsonValue } from 'type-fest';
import { unwrap } from 'zresult';

const uuidPattern =
  '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

type WhookAWSLambdaRouteEvent =
  | APIGatewayProxyEvent
  | ALBEvent
  | CloudFrontRequestEvent;
type WhookAWSLambdaRouteResult =
  | APIGatewayProxyResult
  | ALBResult
  | CloudFrontResultResponse;

interface NormalizedAWSHTTPLambdaEvent {
  source: 'apigateway' | 'alb' | 'cloudfront';
  body: string | null;
  headers: Record<string, string>;
  httpMethod: string;
  isBase64Encoded: boolean;
  multiValueHeaders: Record<string, string[]>;
  multiValueQueryStringParameters: Record<string, string[]>;
  path: string;
  pathParameters: Record<string, string | undefined>;
  requestId: string;
  requestTimeEpoch: number;
  resourcePath: string;
  userAgent?: string;
}

export interface WhookAWSLambdaRouteHandlerWrapperDependencies {
  MAIN_API: WhookOpenAPI;
  MAIN_DEFINITION: WhookMainDefinition;
  ENV: AppEnvVars;
  DECODERS?: WhookDecoders;
  ENCODERS?: WhookEncoders;
  PARSED_HEADERS?: string[];
  PARSERS?: WhookParsers;
  STRINGIFIERS?: WhookStringifiers;
  BUFFER_LIMIT?: string;
  COERCION_OPTIONS: WhookCoercionOptions;
  apm: WhookAPMService;
  obfuscator: WhookObfuscatorService;
  errorHandler: WhookErrorHandler;
  schemaValidators: WhookSchemaValidatorsService;
  time: TimeService;
  log?: LogService;
}

/**
 * Wrap an handler to make it work with a route AWS Lambda.
 * @param  {Object}   services
 * The service dependencies
 * @param  {Object}   services.MAIN_DEFINITION
 * A route definition for that handler
 * @param  {Object}   services.MAIN_API
 * An OpenAPI definition for that handler
 * @param  {Object}   services.ENV
 * The process environment
 * @param  {Object}   services.DECODERS
 * Request body decoders available
 * @param  {Object}   services.ENCODERS
 * Response body encoders available
 * @param  {Object}   services.PARSED_HEADERS
 * A list of headers that should be parsed as JSON
 * @param  {Object}   services.PARSERS
 * Request body parsers available
 * @param  {Object}   services.STRINGIFIERS
 * Response body stringifiers available
 * @param  {Object}   services.BUFFER_LIMIT
 * The buffer size limit
 * @param  {Object}   services.apm
 * An application monitoring service
 * @param  {Object}   services.obfuscator
 * A service to hide sensible values
 * @param  {Object}   services.errorHandler
 * A service that changes any error to Whook response
 * @param  {Object}   [services.time]
 * An optional time service
 * @param  {Function}   [services.log=noop]
 * An optional logging service
 * @return {Promise<Object>}
 * A promise of an object containing the reshaped env vars.
 */

async function initWrapRouteHandlerForAWSLambda({
  MAIN_DEFINITION,
  MAIN_API,
  ENV,
  DECODERS = DEFAULT_DECODERS,
  ENCODERS = DEFAULT_ENCODERS,
  PARSERS = DEFAULT_PARSERS,
  STRINGIFIERS = DEFAULT_STRINGIFIERS,
  BUFFER_LIMIT = DEFAULT_BUFFER_LIMIT,
  PARSED_HEADERS = [],
  COERCION_OPTIONS = DEFAULT_COERCION_OPTIONS,
  time,
  apm,
  obfuscator,
  errorHandler,
  schemaValidators,
  log = noop,
}: WhookAWSLambdaRouteHandlerWrapperDependencies): Promise<
  WhookRouteHandlerWrapper<WhookRouteHandler>
> {
  log('debug', '📥 - Initializing the AWS Lambda consumer wrapper.');

  if (MAIN_DEFINITION.type !== 'route') {
    throw new YError('E_UNEXPECTED_MAIN_DEFINITION', [MAIN_DEFINITION]);
  }

  const consumableCharsets = Object.keys(DECODERS);
  const produceableCharsets = Object.keys(ENCODERS);
  const path = MAIN_DEFINITION.path;
  const pathItem = MAIN_API.paths?.[path];

  if (typeof pathItem === 'undefined' || '$ref' in pathItem) {
    throw new YError('E_BAD_PATH_ITEM', [path, pathItem]);
  }

  const method = MAIN_DEFINITION.method;
  const operation = pathItem[method];

  if (typeof operation === 'undefined' || '$ref' in operation) {
    throw new YError('E_BAD_OPERATION', [path, method, operation]);
  }

  const pathItemParameters = await resolveParameters(
    { API: MAIN_API, log },
    pathItem.parameters || [],
  );
  const pathItemValidators = await createParametersValidators(
    {
      API: MAIN_API,
      COERCION_OPTIONS,
      schemaValidators,
    },
    pathItemParameters,
  );

  const operationParameters = await resolveParameters(
    { API: MAIN_API, log },
    operation.parameters || [],
  );
  const ammendedParameters = await resolveParameters(
    { API: MAIN_API, log },
    await extractOperationSecurityParameters({ API: MAIN_API }, operation),
  );
  const operationValidators = await createParametersValidators(
    {
      API: MAIN_API,
      COERCION_OPTIONS,
      schemaValidators,
    },
    operationParameters.concat(ammendedParameters),
  );
  const bodyValidator = await prepareBodyValidator(
    { API: MAIN_API, schemaValidators },
    operation,
  );

  const consumableMediaTypes = await extractConsumableMediaTypes(
    MAIN_API,
    operation,
  );
  const produceableMediaTypes = await extractProduceableMediaTypes(
    MAIN_API,
    operation,
  );

  const wrapper = async (
    handler: WhookRouteHandler,
  ): Promise<WhookRouteHandler> => {
    const wrappedHandler = handleForAWSHTTPLambda.bind(
      null,
      {
        MAIN_API,
        ENV,
        DECODERS,
        ENCODERS,
        PARSED_HEADERS,
        PARSERS,
        STRINGIFIERS,
        BUFFER_LIMIT,
        apm,
        obfuscator,
        errorHandler,
        log,
        time,
      },
      {
        handler,
        operation,
        config: MAIN_DEFINITION.config || {},
        parametersValidators: {
          path: {
            ...pathItemValidators.path,
            ...operationValidators.path,
          },
          query: {
            ...pathItemValidators.query,
            ...operationValidators.query,
          },
          header: {
            ...pathItemValidators.header,
            ...operationValidators.header,
          },
          cookie: {
            ...pathItemValidators.cookie,
            ...operationValidators.cookie,
          },
          querystring: {},
        },
        consumableMediaTypes,
        produceableMediaTypes,
        consumableCharsets,
        produceableCharsets,
        bodyValidator,
      },
      { ...MAIN_DEFINITION, operation },
    );

    return wrappedHandler as unknown as WhookRouteHandler;
  };

  return wrapper;
}

async function handleForAWSHTTPLambda(
  {
    ENV,
    MAIN_API,
    DECODERS,
    ENCODERS,
    PARSED_HEADERS,
    PARSERS,
    STRINGIFIERS,
    BUFFER_LIMIT,
    apm,
    errorHandler,
    obfuscator,
    log,
    time,
  }: Omit<
    Required<WhookAWSLambdaRouteHandlerWrapperDependencies>,
    'MAIN_DEFINITION' | 'COERCION_OPTIONS' | 'schemaValidators'
  >,
  {
    handler,
    operation,
    parametersValidators,
    consumableMediaTypes,
    produceableMediaTypes,
    consumableCharsets,
    produceableCharsets,
    bodyValidator,
  }: Omit<WhookHTTPRouterDescriptor, 'queryParser'> & {
    consumableCharsets: string[];
    produceableCharsets: string[];
  },
  definition: WhookRouteDefinition,
  event: WhookAWSLambdaRouteEvent,
) {
  const normalizedEvent = normalizeAWSRequestEvent(definition, event);
  const startTime = time();
  const bufferLimit =
    bytes.parse(BUFFER_LIMIT) || (bytes.parse(DEFAULT_BUFFER_LIMIT) as number);

  log(
    'info',
    'AWS_REQUEST_EVENT',
    JSON.stringify({
      ...normalizedEvent,
      body: obfuscateEventBody(obfuscator, normalizedEvent.body),
      headers: obfuscator.obfuscateSensibleHeaders(normalizedEvent.headers),
      multiValueHeaders: obfuscator.obfuscateSensibleHeaders(
        normalizedEvent.multiValueHeaders,
      ),
    }),
  );

  const request = await awsRequestEventToRequest(normalizedEvent);
  let response: WhookResponse;
  let responseLog: {
    type: string;
    statusCode: number;
    code?: string;
    params?: JsonValue[];
    stack?: string;
  };
  let responseSpec: WhookResponseBodySpec = DEFAULT_RESPONSE_BODY_SPEC;

  log(
    'debug',
    'REQUEST',
    JSON.stringify({
      ...request,
      body: request.body ? 'Stream' : undefined,
      headers: obfuscator.obfuscateSensibleHeaders(request.headers),
    }),
  );

  const parametersValues: WhookRouteHandlerParameters = {
    query: {},
    headers: {},
    path: {},
    cookies: {},
    body: undefined as unknown as WhookRequestBody,
  };

  try {
    try {
      for (const location of Object.keys(parametersValidators)) {
        if (location === 'query') {
          for (const [name, validator] of Object.entries(
            parametersValidators.query,
          )) {
              parametersValues.query[name] = validator(
              normalizedEvent.multiValueQueryStringParameters &&
                typeof normalizedEvent.multiValueQueryStringParameters[name] !==
                  'undefined'
                ? normalizedEvent.multiValueQueryStringParameters[name].toString()
                : undefined,
            );
          }
        } else if (location === 'header') {
          for (const [name, validator] of Object.entries(
            parametersValidators.header,
          )) {
            // header names are case insensitive
            const canonicalName = name.toLowerCase();

            parametersValues.headers[name] = validator(
              typeof request.headers[canonicalName] !== 'undefined'
                ? request.headers[canonicalName].toString()
                : undefined,
            );
          }
        } else if (location === 'path') {
          for (const [name, validator] of Object.entries(
            parametersValidators.path,
          )) {
              parametersValues.path[name] = validator(
              normalizedEvent.pathParameters &&
                typeof normalizedEvent.pathParameters[name] !== 'undefined'
                ? normalizedEvent.pathParameters[name].toString()
                : undefined,
            );
          }
        }
      }

      const bodySpec = extractBodySpec(
        request,
        consumableMediaTypes || [],
        consumableCharsets,
      );

      responseSpec = extractResponseSpec(
        operation,
        request,
        produceableMediaTypes || [],
        produceableCharsets,
      );

      const body = await getBody(
        {
          API: MAIN_API,
          DECODERS,
          PARSERS,
          bufferLimit,
        },
        operation,
        request.body as Readable,
        bodySpec,
      );

      bodyValidator(operation, bodySpec.contentType, body);

      if (typeof body !== 'undefined') {
        parametersValues.body = body;
      }
    } catch (err) {
      throw YHTTPError.cast(err as Error, undefined, undefined, 400);
    }

    response = await executeHandler(definition, handler, parametersValues);

    response.headers = response.headers || {};

    if (response.body) {
      response.headers['content-type'] =
        response.headers['content-type'] || responseSpec.contentTypes[0];
    }

    const responseContentType =
      pickFirstHeaderValue('content-type', response.headers || {}) ||
      'text/plain';

    const responseObject =
      operation.responses && operation.responses[response.status]
        ? unwrap(
            await ensureResolvedObject(
              MAIN_API,
              operation.responses[response.status] as
                | OpenAPIResponse<ExpressiveJSONSchema, OpenAPIExtension>
                | OpenAPIReference<
                    OpenAPIResponse<ExpressiveJSONSchema, OpenAPIExtension>
                  >,
            ),
          )
        : undefined;

    const responseSchema =
      responseObject &&
      responseObject.content &&
      responseObject.content?.[responseContentType] &&
      'schema' in responseObject.content[responseContentType] &&
      (unwrap(
        await ensureResolvedObject(
          MAIN_API,
          responseObject.content?.[responseContentType].schema,
        ),
      ) as ExpressiveJSONSchema);

    // Check the stringifyer only when a schema is
    // specified and it is not a binary one
    const responseHasSchema =
      typeof responseSchema === 'boolean' ||
      (typeof responseSchema === 'object' &&
        responseSchema &&
        !(
          'type' in responseSchema &&
          responseSchema.type === 'string' &&
          responseSchema.format === 'binary'
        ));

    if (responseHasSchema && !STRINGIFIERS[responseContentType]) {
      throw new YHTTPError(500, 'E_STRINGIFYER_LACK', [
        response.headers['content-type'],
        response,
      ]);
    }
    if (response.body) {
      checkResponseMediaType(
        request,
        responseSpec,
        produceableMediaTypes || [],
      );
      checkResponseCharset(request, responseSpec, produceableCharsets);
    }
    responseLog = {
      type: 'success',
      statusCode: response.status,
    };
    log('debug', JSON.stringify(responseLog));
  } catch (err) {
    response = await errorHandler(
      normalizedEvent.requestId,
      responseSpec,
      err as Error,
    );

    responseLog = {
      type: 'error',
      code: (err as YError)?.code || 'E_UNEXPECTED',
      statusCode: response.status,
      params: ((err as YError)?.debug as JsonValue[]) || [],
      stack: printStackTrace(err),
    };

    log('error', JSON.stringify(responseLog));

    response = {
      ...response,
      headers: {
        ...response.headers,
        'content-type': 'application/json',
      },
    };
  }

  log(
    'debug',
    'RESPONSE',
    JSON.stringify({
      ...response,
      body: obfuscateEventBody(obfuscator, response.body),
      headers: obfuscator.obfuscateSensibleHeaders(response.headers || {}),
    }),
  );

  const awsResponse = await responseToAWSResponseEvent(
    await sendBody(
      {
        ENCODERS,
        STRINGIFIERS,
      },
      response,
    ),
    normalizedEvent.source,
  );

  log(
    'debug',
    'AWS_RESPONSE_EVENT',
    JSON.stringify({
      ...awsResponse,
      body: obfuscateEventBody(obfuscator, awsResponse.body),
      headers: obfuscator.obfuscateSensibleHeaders(
        awsResponse.headers as Record<string, string>,
      ),
    }),
  );

  const transactionId =
    pickAllHeaderValues('x-transaction-id', request.headers).filter((value) =>
      new RegExp(uuidPattern).test(value),
    )[0] ||
    normalizedEvent.requestId ||
    'no_id';

  apm('CALL', {
    id: normalizedEvent.requestId,
    transactionId,
    environment: ENV.NODE_ENV,
    method: normalizedEvent.httpMethod,
    resourcePath: normalizedEvent.resourcePath,
    path: normalizedEvent.path,
    userAgent: normalizedEvent.userAgent || 'no_user_agent',
    triggerTime: normalizedEvent.requestTimeEpoch,
    lambdaName: operation.operationId,
    parameters: obfuscator.obfuscateSensibleProps(
      parametersValues as unknown as JsonValue,
    ),
    status: response.status,
    headers: obfuscator.obfuscateSensibleHeaders(
      Object.keys(response.headers || {}).reduce(
        (finalHeaders, headerName) => ({
          ...finalHeaders,
          ...((PARSED_HEADERS || []).includes(headerName)
            ? {}
            : {
                [headerName]: response.headers?.[headerName],
              }),
        }),
        {},
      ),
    ) as JsonValue,
    bodyLength: awsResponse.body ? awsResponse.body.length : 0,
    type: responseLog.type,
    stack: responseLog.stack || 'no_stack',
    // code: responseLog.code,
    // params: responseLog.params,
    startTime,
    endTime: time(),
    ...(PARSED_HEADERS || []).reduce(
      (result, parsedHeader) => ({
        ...result,
        ...(response.headers?.[parsedHeader]
          ? JSON.parse(response.headers[parsedHeader][0])
          : {}),
      }),
      {},
    ),
  });

  return awsResponse;
}

async function awsRequestEventToRequest(
  event: NormalizedAWSHTTPLambdaEvent,
): Promise<WhookRequest> {
  const queryStringParametersNames = Object.keys(
    event.multiValueQueryStringParameters || {},
  );
  const request: WhookRequest = {
    method: event.httpMethod.toLowerCase(),
    headers: lowerCaseHeaders({
      ...event.headers,
      ...event.multiValueHeaders,
    }) as Record<string, string | string[]>,
    url:
      event.path +
      (queryStringParametersNames.length
        ? SEARCH_SEPARATOR +
          qs.stringify(event.multiValueQueryStringParameters || {})
        : ''),
  };

  if (event.body) {
    const buf = Buffer.from(
      event.body,
      event.isBase64Encoded ? 'base64' : 'utf8',
    );
    const bodyStream = new stream.PassThrough();

    request.headers['content-length'] = buf.length.toString();
    request.body = bodyStream;
    bodyStream.write(buf);
    bodyStream.end();
  }

  return request;
}

export async function responseToAWSResponseEvent(
  response: WhookResponse,
  source: NormalizedAWSHTTPLambdaEvent['source'] = 'apigateway',
): Promise<WhookAWSLambdaRouteResult> {
  const body = await responseToBody(response);

  if (source === 'cloudfront') {
    return responseToCloudFrontResponseEvent(response, body);
  }

  const amazonResponse: APIGatewayProxyResult | ALBResult = {
    statusCode: response.status,
    headers: Object.keys(response.headers || {}).reduce(
      (stringHeaders, name) => ({
        ...stringHeaders,
        ...(typeof response.headers?.[name] === 'string'
          ? {
              [name]: response.headers[name],
            }
          : {}),
      }),
      {},
    ),
    multiValueHeaders: Object.keys(response.headers || {}).reduce(
      (stringHeaders, name) => ({
        ...stringHeaders,
        ...(response.headers?.[name] instanceof Array
          ? {
              [name]: response.headers[name],
            }
          : {}),
      }),
      {},
    ),
    body: undefined as unknown as string,
  };

  if (body) {
    amazonResponse.body = body.content;
    if (body.isBase64Encoded) {
      amazonResponse.isBase64Encoded = true;
    }
  }

  return amazonResponse;
}

/**
 * Normalize API Gateway, ALB, and CloudFront HTTP events into a single shape
 * consumed by the Whook AWS route wrapper.
 */
export function normalizeAWSRequestEvent(
  definition: WhookRouteDefinition,
  event: WhookAWSLambdaRouteEvent,
): NormalizedAWSHTTPLambdaEvent {
  if (isCloudFrontRequestEvent(event)) {
    return normalizeCloudFrontRequestEvent(definition, event);
  }

  if (isALBEvent(event)) {
    return normalizeALBRequestEvent(definition, event);
  }

  return {
    source: 'apigateway',
    body: event.body || null,
    headers: compactHeaders(event.headers || {}),
    httpMethod: event.requestContext.httpMethod,
    isBase64Encoded: event.isBase64Encoded,
    multiValueHeaders: compactMultiValueHeaders(event.multiValueHeaders || {}),
    multiValueQueryStringParameters: compactMultiValueHeaders(
      event.multiValueQueryStringParameters || {},
    ),
    path: event.requestContext.path,
    pathParameters: compactHeaders(event.pathParameters || {}),
    requestId: event.requestContext.requestId,
    requestTimeEpoch: event.requestContext.requestTimeEpoch,
    resourcePath: event.requestContext.resourcePath,
    userAgent: event.requestContext.identity?.userAgent || undefined,
  };
}

function isALBEvent(event: WhookAWSLambdaRouteEvent): event is ALBEvent {
  return 'httpMethod' in event && 'elb' in event.requestContext;
}

function isCloudFrontRequestEvent(
  event: WhookAWSLambdaRouteEvent,
): event is CloudFrontRequestEvent {
  return 'Records' in event;
}

function normalizeALBRequestEvent(
  definition: WhookRouteDefinition,
  event: ALBEvent,
): NormalizedAWSHTTPLambdaEvent {
  const requestTimeEpoch = Date.now();
  const headers = compactHeaders(event.headers || {});
  const multiValueHeaders = compactMultiValueHeaders(
    event.multiValueHeaders || {},
  );
  const multiValueQueryStringParameters = compactMultiValueHeaders(
    event.multiValueQueryStringParameters || {},
  );
  const normalizedHeaders = lowerCaseHeaders({
    ...headers,
    ...multiValueHeaders,
  });

  return {
    source: 'alb',
    body: event.body || null,
    headers,
    httpMethod: event.httpMethod,
    isBase64Encoded: event.isBase64Encoded,
    multiValueHeaders,
    multiValueQueryStringParameters:
      Object.keys(multiValueQueryStringParameters).length
        ? multiValueQueryStringParameters
        : stringifyALBQueryParameters(event.queryStringParameters),
    path: event.path,
    pathParameters: extractPathParameters(definition.path, event.path),
    requestId:
      pickFirstHeaderValue('x-amzn-trace-id', normalizedHeaders) ||
      `alb:${requestTimeEpoch}`,
    requestTimeEpoch,
    resourcePath: definition.path,
    userAgent: pickFirstHeaderValue('user-agent', normalizedHeaders),
  };
}

function normalizeCloudFrontRequestEvent(
  definition: WhookRouteDefinition,
  event: CloudFrontRequestEvent,
): NormalizedAWSHTTPLambdaEvent {
  const requestTimeEpoch = Date.now();
  const request = event.Records[0].cf.request;
  const config = event.Records[0].cf.config;
  const { headers, multiValueHeaders } = normalizeCloudFrontHeaders(
    request.headers || {},
  );
  const multiValueQueryStringParameters =
    parseMultiValueQueryStringParameters(request.querystring);

  return {
    source: 'cloudfront',
    body:
      request.body && typeof request.body.data !== 'undefined'
        ? request.body.data
        : null,
    headers,
    httpMethod: request.method,
    isBase64Encoded: request.body?.encoding === 'base64',
    multiValueHeaders,
    multiValueQueryStringParameters,
    path: request.uri,
    pathParameters: extractPathParameters(definition.path, request.uri),
    requestId: config.requestId,
    requestTimeEpoch,
    resourcePath: definition.path,
    userAgent: pickFirstHeaderValue('user-agent', headers),
  };
}

function stringifyALBQueryParameters(
  queryStringParameters?: Record<string, string | undefined>,
): Record<string, string[]> {
  const multiValueQueryStringParameters = {} as Record<string, string[]>;

  for (const [key, value] of Object.entries(queryStringParameters || {})) {
    if (typeof value !== 'undefined') {
      multiValueQueryStringParameters[key] = [value];
    }
  }

  return multiValueQueryStringParameters;
}

function normalizeCloudFrontHeaders(cloudFrontHeaders: CloudFrontHeaders): {
  headers: Record<string, string>;
  multiValueHeaders: Record<string, string[]>;
} {
  const headers = {} as Record<string, string>;
  const multiValueHeaders = {} as Record<string, string[]>;

  for (const [name, values] of Object.entries(cloudFrontHeaders)) {
    if (values[0]?.value) {
      headers[name] = values[0].value;
    }
    if (values.length) {
      multiValueHeaders[name] = values.map(({ value }) => value);
    }
  }

  return {
    headers,
    multiValueHeaders,
  };
}

function parseMultiValueQueryStringParameters(querystring: string) {
  const parsedQueryString = new URLSearchParams(querystring);

  return [...new Set(parsedQueryString.keys())].reduce(
    (result, key) => ({
      ...result,
      [key]: parsedQueryString.getAll(key),
    }),
    {} as Record<string, string[]>,
  );
}

/**
 * Extract path parameters from a Whook route template.
 * Returns an empty object when the request path does not match the template.
 */
export function extractPathParameters(
  routePath: string,
  requestPath: string,
): Record<string, string | undefined> {
  const routeSegments = routePath.split('/').filter(Boolean);
  const requestSegments = requestPath.split('/').filter(Boolean);
  const pathParameters = {} as Record<string, string | undefined>;

  if (routeSegments.length !== requestSegments.length) {
    return {};
  }

  for (const [index, segment] of routeSegments.entries()) {
    if (!(segment.startsWith('{') && segment.endsWith('}'))) {
      if (segment !== requestSegments[index]) {
        return {};
      }
      continue;
    }

    pathParameters[segment.slice(1, -1)] = decodeURIComponent(
      requestSegments[index],
    );
  }

  return pathParameters;
}

async function responseToBody(response: WhookResponse) {
  if (!response.body) {
    return undefined;
  }

  const stream = response.body as Readable;
  const buf: Buffer = await new Promise((resolve, reject) => {
    const chunks = [] as Buffer[];

    stream.once('end', () => resolve(Buffer.concat(chunks)));
    stream.once('error', reject);
    stream.on('readable', () => {
      let data;
      while ((data = stream.read())) {
        chunks.push(data);
      }
    });
  });
  const contentType = pickFirstHeaderValue('content-type', response.headers || {});

  if (
    contentType &&
    (contentType.startsWith('image/') ||
      contentType.startsWith('application/pdf'))
  ) {
    return {
      content: buf.toString('base64'),
      isBase64Encoded: true,
    };
  }

  return {
    content: buf.toString(),
    isBase64Encoded: false,
  };
}

function responseToCloudFrontResponseEvent(
  response: WhookResponse,
  body?: {
    content: string;
    isBase64Encoded: boolean;
  },
): CloudFrontResultResponse {
  const cloudFrontHeaders = {} as CloudFrontHeaders;

  for (const [name, headerValue] of Object.entries(response.headers || {})) {
    cloudFrontHeaders[name] = normalizeHeaderValues(headerValue).map((value) => ({
      value: String(value),
    }));
  }

  return {
    status: String(response.status),
    headers: cloudFrontHeaders,
    ...(body
      ? {
          body: body.content,
          bodyEncoding: body.isBase64Encoded ? 'base64' : 'text',
        }
      : {}),
  };
}

function compactHeaders(
  headers: Record<string, string | null | undefined>,
): Record<string, string> {
  const compactedHeaders = {} as Record<string, string>;

  for (const [key, value] of Object.entries(headers)) {
    if (value !== null && typeof value !== 'undefined') {
      compactedHeaders[key] = value;
    }
  }

  return compactedHeaders;
}

function normalizeHeaderValues(
  headerValue: string | number | boolean | (string | number | boolean)[],
): (string | number | boolean)[] {
  return Array.isArray(headerValue) ? headerValue : [headerValue];
}

function compactMultiValueHeaders(
  headers: Record<string, string[] | null | undefined>,
): Record<string, string[]> {
  const compactedHeaders = {} as Record<string, string[]>;

  for (const [key, value] of Object.entries(headers)) {
    if (value !== null && typeof value !== 'undefined') {
      compactedHeaders[key] = value;
    }
  }

  return compactedHeaders;
}

function obfuscateEventBody<T>(
  obfuscator: WhookObfuscatorService,
  rawBody: string | T,
): string | T {
  if (typeof rawBody === 'string') {
    try {
      const jsonBody = JSON.parse(rawBody);

      return JSON.stringify(obfuscator.obfuscateSensibleProps(jsonBody));
      // eslint-disable-next-line
    } catch (err) {}
  }
  return rawBody;
}

export default autoService(initWrapRouteHandlerForAWSLambda);
