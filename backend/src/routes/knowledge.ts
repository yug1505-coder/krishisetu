import { Router, Request, Response } from 'express';
import { pool } from '../config/db';
import { authMiddleware } from '../middleware/auth';
import { chunkText } from '../utils/textChunker';
import { cosineSimilarity, getEmbedding } from '../utils/embeddings';

const router = Router();

router.use(authMiddleware);

interface ChunkSearchRow {
  id: number;
  document_id: number;
  title: string;
  category: string | null;
  chunk_index: number;
  content: string;
  embedding: number[] | null;
  keyword_rank: number | string | null;
}

router.post('/documents', async (req: Request, res: Response): Promise<void> => {
  const { title, content, category } = req.body as {
    title?: string;
    content?: string;
    category?: string;
  };

  if (!title?.trim() || !content?.trim()) {
    res.status(400).json({ error: 'Title and content are required' });
    return;
  }

  const trimmedTitle = title.trim();
  const trimmedContent = content.trim();
  const normalizedCategory = category?.trim() || null;

  const chunks = chunkText(trimmedContent);
  if (chunks.length === 0) {
    res.status(400).json({ error: 'Document content produced no chunks' });
    return;
  }

  const client = await pool.connect();
  try {
    const embeddings = await Promise.all(chunks.map((chunk) => getEmbedding(chunk)));

    await client.query('BEGIN');

    const docResult = await client.query(
      `INSERT INTO documents (title, category, content, uploaded_by)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, category, created_at`,
      [trimmedTitle, normalizedCategory, trimmedContent, req.user?.id ?? null]
    );
    const document = docResult.rows[0];

    for (let i = 0; i < chunks.length; i += 1) {
      await client.query(
        `INSERT INTO document_chunks (document_id, chunk_index, content, embedding)
         VALUES ($1, $2, $3, $4::jsonb)`,
        [document.id, i, chunks[i], JSON.stringify(embeddings[i])]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ document, chunkCount: chunks.length });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create document error:', err);
    res.status(500).json({ error: 'Failed to store document' });
  } finally {
    client.release();
  }
});

router.get('/documents', async (_req: Request, res: Response): Promise<void> => {
  try {
    const result = await pool.query(
      `SELECT id, title, category, created_at
       FROM documents
       ORDER BY created_at DESC, id DESC`
    );
    res.json({ documents: result.rows });
  } catch (err) {
    console.error('List documents error:', err);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

router.post('/search', async (req: Request, res: Response): Promise<void> => {
  const { query, topK = 5 } = req.body as {
    query?: string;
    topK?: number;
  };

  if (!query?.trim()) {
    res.status(400).json({ error: 'Search query is required' });
    return;
  }

  const trimmedQuery = query.trim();
  const limit = Number.isInteger(topK) && topK > 0 ? Math.min(topK, 50) : 5;

  try {
    const queryEmbedding = await getEmbedding(trimmedQuery);

    const result = await pool.query<ChunkSearchRow>(
      `SELECT dc.id,
              dc.document_id,
              d.title,
              d.category,
              dc.chunk_index,
              dc.content,
              dc.embedding,
              ts_rank(dc.search_vector, plainto_tsquery('english', $1)) AS keyword_rank
       FROM document_chunks dc
       INNER JOIN documents d ON d.id = dc.document_id`,
      [trimmedQuery]
    );

    const rows = result.rows;
    const maxKeywordRank = rows.reduce((max, row) => {
      const rank = Number(row.keyword_rank) || 0;
      return rank > max ? rank : max;
    }, 0);

    const ranked = rows
      .map((row) => {
        const rawKeywordScore = Number(row.keyword_rank) || 0;
        const normalizedKeywordScore =
          maxKeywordRank > 0 ? rawKeywordScore / maxKeywordRank : 0;
        const embedding = Array.isArray(row.embedding) ? row.embedding : [];
        const semanticScore = Math.max(0, cosineSimilarity(queryEmbedding, embedding));
        const score = 0.4 * normalizedKeywordScore + 0.6 * semanticScore;

        return {
          id: row.id,
          document_id: row.document_id,
          title: row.title,
          category: row.category,
          chunk_index: row.chunk_index,
          content: row.content,
          keyword_score: Number(normalizedKeywordScore.toFixed(4)),
          semantic_score: Number(semanticScore.toFixed(4)),
          score: Number(score.toFixed(4)),
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    res.json({ results: ranked });
  } catch (err) {
    console.error('Hybrid search error:', err);
    res.status(500).json({ error: 'Failed to search knowledge base' });
  }
});

export default router;
