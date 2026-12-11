/** Viết thẻ từ vựng bằng một mô hình AI. Trả JSON thô, service tự kiểm tra lại từng thẻ. */
export interface CardWriter {
  writeCards(prompt: { system: string; user: string }): Promise<unknown>;
  /** Chấm câu chế độ Đặt câu. Không có thì service chỉ lọc bằng code. */
  gradeSentences?(prompt: { system: string; user: string }): Promise<unknown>;
}

export const CARD_WRITER = Symbol('CARD_WRITER');

/** Lỗi từ dịch vụ AI. `rateLimited` là gói miễn phí đang hết lượt theo phút hoặc theo ngày. */
export class CardWriterError extends Error {
  constructor(
    message: string,
    readonly rateLimited = false,
  ) {
    super(message);
  }
}

const TIMEOUT_MS = 30_000;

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
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  writeCards(prompt: { system: string; user: string }): Promise<unknown> {
    return this.generate(prompt, RESPONSE_SCHEMA);
  }

  gradeSentences(prompt: { system: string; user: string }): Promise<unknown> {
    return this.generate(prompt, GRADE_SCHEMA);
  }

  private async generate(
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
      throw new CardWriterError(`Không gọi được Gemini: ${String(error)}`);
    }
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new CardWriterError(
        `Gemini trả ${response.status}${detail ? `: ${detail.slice(0, 500)}` : ''}`,
        response.status === 429,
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
