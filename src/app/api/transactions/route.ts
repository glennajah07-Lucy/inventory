import pool from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const type = searchParams.get('type') || '';
        const item_id = searchParams.get('item_id') || '';

        let query = `
      SELECT t.*, i.name as item_name, i.code as item_code 
      FROM transactions t 
      LEFT JOIN items i ON t.item_id = i.id 
      WHERE 1=1
    `;
        const params: (string | number)[] = [];

        if (type) {
            query += ` AND t.type = ?`;
            params.push(type);
        }
        if (item_id) {
            query += ` AND t.item_id = ?`;
            params.push(parseInt(item_id));
        }

        query += ` ORDER BY t.date DESC`;

        const [rows] = await pool.query(query, params);
        return NextResponse.json(rows);
    } catch (error) {
        console.error('GET /api/transactions error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { item_id, type, quantity, notes, date } = body;

        // Update item quantity
        if (type === 'masuk') {
            await pool.query('UPDATE items SET quantity = quantity + ? WHERE id = ?', [quantity, item_id]);
        } else if (type === 'keluar' || type === 'hapus') {
            await pool.query('UPDATE items SET quantity = quantity - ? WHERE id = ?', [quantity, item_id]);
        }

        const [result] = await pool.query(
            'INSERT INTO transactions (item_id, type, quantity, notes, date) VALUES (?, ?, ?, ?, ?)',
            [item_id, type, quantity, notes || null, date || new Date()]
        );

        return NextResponse.json({ success: true, result }, { status: 201 });
    } catch (error) {
        console.error('POST /api/transactions error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
