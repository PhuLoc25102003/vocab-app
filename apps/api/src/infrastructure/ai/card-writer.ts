/** Viết thẻ từ vựng bằng một mô hình AI. Trả JSON thô, service tự kiểm tra lại từng thẻ. */
export interface CardWriter {
  writeCards(prompt: { system: string; user: string }): Promise<unknown>;
  /** Chấm câu chế độ Đặt câu. Không có thì service chỉ lọc bằng code. */
  gradeSentences?(prompt: { system: string; user: string }): Promise<unknown>;
}

export const CARD_WRITER = Symbol('CARD_WRITER');

/**
 * Lỗi từ dịch vụ AI. `rateLimited` là gói miễn phí đang hết lượt theo phút hoặc theo ngày,
 * `retryable` là lỗi tạm (mạng, máy chủ quá tải) nên gọi lại.
 */
export class CardWriterError extends Error {
  constructor(
    message: string,
    readonly rateLimited = false,
    readonly retryable = false,
  ) {
    super(message);
  }
}

const TIMEOUT_MS = 30_000;
/**
 * Nghỉ trước mỗi lần thử lại. Gemini gói miễn phí hay trả 503 "high demand" trong vài giây,
 * gọi lại ngay sau đó thường được.
 */
export const RETRY_DELAYS_MS = [1_000, 2_000];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Lỗi phía Gemini có thể tự hết khi gọi lại: máy chủ quá tải hoặc lỗi tạm. 429 là hết lượt. */
const isTransient = (status: number) =>
  status === 500 || status === 502 || status === 503 || status === 504;

/** Định dạng trả về, Gemini bắt buộc tuân theo nên không phải đoán JSON từ chữ. */
const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    cards: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          term: { type: 'STRING' },
          definition: { type: 'STRING' },
          phonetic: { type: 'STRING' },
          example: { type: 'STRING' },
        },
        required: ['term', 'definition', 'phonetic', 'example'],
        propertyOrdering: ['term', 'definition', 'phonetic', 'example'],
      },
    },
  },
  required: ['cards'],
};

/** Kết quả chấm câu, mỗi câu một mục, giữ ngắn để tốn ít token đầu ra. */
const GRADE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    results: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          score: { type: 'INTEGER' },
          corrected: { type: 'STRING' },
          comment: { type: 'STRING' },
        },
        required: ['id', 'score', 'corrected', 'comment'],
        propertyOrdering: ['id', 'score', 'corrected', 'comment'],
      },
    },
  },
  required: ['results'],
};

export const DEFAULT_GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com';

/** Gemini API gói miễn phí (Google AI Studio). */
export class GeminiCardWriter implements CardWriter {
  private readonly baseUrl: string;

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
    baseUrl = DEFAULT_GEMINI_BASE_URL,
    private readonly retryDelaysMs: readonly number[] = RETRY_DELAYS_MS,
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  writeCards(prompt: { system: string; user: string }): Promise<unknown> {
    return this.generate(prompt, RESPONSE_SCHEMA);
  }

  gradeSentences(prompt: { system: string; user: string }): Promise<unknown> {
    return this.generate(prompt, GRADE_SCHEMA);
  }

  /** Gọi lại khi lỗi mạng hoặc Gemini quá tải. Hết 30 giây chờ thì không gọi lại để học sinh khỏi đợi lâu. */
  private async generate(
    prompt: { system: string; user: string },
    responseSchema: object,
  ): Promise<unknown> {
    for (const delay of this.retryDelaysMs) {
      try {
        return await this.generateOnce(prompt, responseSchema);
      } catch (error) {
        if (!(error instanceof CardWriterError) || !error.retryable) throw error;
      }
      await sleep(delay);
    }
    return this.generateOnce(prompt, responseSchema);
  }

  private async generateOnce(
    { system, user }: { system: string; user: string },
    responseSchema: object,
  ): Promise<unknown> {
    let response: Response;
    try {
      response = await fetch(
        `${this.baseUrl}/v1beta/models/${encodeURIComponent(this.model)}:generateContent`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': this.apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: 'user', parts: [{ text: user }] }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
              // Không đặt `thinkingConfig`: mỗi đời model nhận tham số khác nhau (`thinkingBudget: 0`
              // bị model mới từ chối), để mặc định thì model nào cũng chạy.
              responseSchema,
            },
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        },
      );
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError';
      throw new CardWriterError(`Không gọi được Gemini: ${String(error)}`, false, !timedOut);
    }
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new CardWriterError(
        `Gemini trả ${response.status}${detail ? `: ${detail.slice(0, 500)}` : ''}`,
        response.status === 429,
        isTransient(response.status),
      );
    }
    const body = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = body.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('');
    if (!text) {
      throw new CardWriterError('Gemini không trả nội dung');
    }
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new CardWriterError('Gemini trả JSON hỏng');
    }
  }
}
