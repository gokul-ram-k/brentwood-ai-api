import { Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { ChatOpenAI } from '@langchain/openai';
import { HuggingFaceTransformersEmbeddings } from '@langchain/community/embeddings/hf_transformers';

@Injectable()
export class ChatService {
  private pool: Pool;
  private embeddings;
  private llm;

  constructor() {
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });

    this.embeddings = new HuggingFaceTransformersEmbeddings({
      modelName: 'sentence-transformers/all-MiniLM-L6-v2',
    });

    this.llm = new ChatOpenAI({
      model: 'gpt-4o-mini',
      temperature: 0,
    });
  }

  async *askQuestion(userQuery: string): AsyncGenerator<string> {
    console.log(`Incoming query: ${userQuery}`);

    // 1. Embedding
    const queryVector = await this.embeddings.embedQuery(userQuery);

    // 2. DB Query
    const result = await this.pool.query(
      `
      SELECT question, answer, metadata, 
             1 - (embedding <=> $1::vector) AS similarity
      FROM brentwood_policy_embeddings
      WHERE is_active = TRUE
      ORDER BY embedding <=> $1::vector
      LIMIT 3
      `,
      [queryVector],
    );

    const rows = result.rows;

    if (!rows.length || rows[0].similarity < 0.75) {
      yield "I'm afraid I don't have the exact details on that in our current policies.";
      return;
    }

    const contextData = rows
      .filter((r) => r.similarity >= 0.6)
      .map((r) => ({
        meta: r.metadata,
        q: r.question,
        a: r.answer,
      }));

    const contextJson = JSON.stringify(contextData);

    const prompt = `
You are a senior authority figure...

${contextJson}

USER QUERY: "${userQuery}"
`;

    // 3. Stream response
    const stream = await this.llm.stream(prompt);

    for await (const chunk of stream) {
      if (chunk.content) {
        yield chunk.content;
      }
    }
  }
}