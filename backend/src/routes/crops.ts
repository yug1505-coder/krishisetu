import { Router, Request, Response } from 'express';
import { pool } from '../config/db';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await pool.query(
      'SELECT * FROM crops WHERE user_id = $1 ORDER BY created_at DESC, id DESC',
      [req.user?.id]
    );
    res.json({ crops: result.rows });
  } catch (err) {
    console.error('List crops error:', err);
    res.status(500).json({ error: 'Failed to fetch crops' });
  }
});

router.post('/', async (req: Request, res: Response): Promise<void> => {
  const { name, variety, planted_date, area_acres, status } = req.body as {
    name?: string;
    variety?: string;
    planted_date?: string;
    area_acres?: number | string;
    status?: string;
  };

  if (!name || !name.trim()) {
    res.status(400).json({ error: 'Crop name is required' });
    return;
  }

  try {
    const result = await pool.query(
      `INSERT INTO crops (user_id, name, variety, planted_date, area_acres, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        req.user?.id,
        name.trim(),
        variety?.trim() || null,
        planted_date || null,
        area_acres !== undefined && area_acres !== '' ? Number(area_acres) : null,
        status?.trim() || 'active',
      ]
    );
    res.status(201).json({ crop: result.rows[0] });
  } catch (err) {
    console.error('Create crop error:', err);
    res.status(500).json({ error: 'Failed to create crop' });
  }
});

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  const cropId = Number(req.params.id);
  if (!Number.isInteger(cropId) || cropId <= 0) {
    res.status(400).json({ error: 'Invalid crop ID' });
    return;
  }

  const { name, variety, planted_date, area_acres, status } = req.body as {
    name?: string;
    variety?: string;
    planted_date?: string;
    area_acres?: number | string;
    status?: string;
  };

  try {
    const result = await pool.query(
      `UPDATE crops
       SET name = COALESCE($1, name),
           variety = COALESCE($2, variety),
           planted_date = COALESCE($3, planted_date),
           area_acres = COALESCE($4, area_acres),
           status = COALESCE($5, status)
       WHERE id = $6 AND user_id = $7
       RETURNING *`,
      [
        name !== undefined ? name.trim() : null,
        variety !== undefined ? variety.trim() : null,
        planted_date !== undefined ? planted_date || null : null,
        area_acres !== undefined && area_acres !== '' ? Number(area_acres) : null,
        status !== undefined ? status.trim() : null,
        cropId,
        req.user?.id,
      ]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Crop not found' });
      return;
    }

    res.json({ crop: result.rows[0] });
  } catch (err) {
    console.error('Update crop error:', err);
    res.status(500).json({ error: 'Failed to update crop' });
  }
});

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  const cropId = Number(req.params.id);
  if (!Number.isInteger(cropId) || cropId <= 0) {
    res.status(400).json({ error: 'Invalid crop ID' });
    return;
  }

  try {
    const result = await pool.query(
      'DELETE FROM crops WHERE id = $1 AND user_id = $2 RETURNING id',
      [cropId, req.user?.id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Crop not found' });
      return;
    }

    res.json({ message: 'Crop deleted', id: result.rows[0].id });
  } catch (err) {
    console.error('Delete crop error:', err);
    res.status(500).json({ error: 'Failed to delete crop' });
  }
});

export default router;
