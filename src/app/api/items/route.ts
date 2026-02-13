import pool from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const search = searchParams.get('search') || '';
        const category = searchParams.get('category') || '';
        const location = searchParams.get('location') || '';
        const condition = searchParams.get('condition') || '';

        let query = `
      SELECT i.*, c.name as category_name, l.name as location_name 
      FROM items i 
      LEFT JOIN categories c ON i.category_id = c.id 
      LEFT JOIN locations l ON i.location_id = l.id 
      WHERE 1=1
    `;
        const params: (string | number)[] = [];

        if (search) {
            query += ` AND (i.name LIKE ? OR i.code LIKE ? OR i.barcode LIKE ? OR i.description LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
        }
        if (category) {
            query += ` AND i.category_id = ?`;
            params.push(parseInt(category));
        }
        if (location) {
            query += ` AND i.location_id = ?`;
            params.push(parseInt(location));
        }
        if (condition) {
            query += ` AND i.\`condition\` = ?`;
            params.push(condition);
        }

        query += ` ORDER BY i.updated_at DESC`;

        const [rows] = await pool.query(query, params);
        return NextResponse.json(rows);
    } catch (error) {
        console.error('GET /api/items error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { code, barcode, name, category_id, location_id, quantity, unit, condition, purchase_price, purchase_date, description } = body;

        const [result] = await pool.query(
            `INSERT INTO items (code, barcode, name, category_id, location_id, quantity, unit, \`condition\`, purchase_price, purchase_date, description) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [code, barcode || null, name, category_id || null, location_id || null, quantity || 0, unit || 'unit', condition || 'baik', purchase_price || 0, purchase_date || null, description || null]
        );

        return NextResponse.json({ success: true, result }, { status: 201 });
    } catch (error: unknown) {
        console.error('POST /api/items error:', error);
        const mysqlError = error as { code?: string };
        if (mysqlError.code === 'ER_DUP_ENTRY') {
            return NextResponse.json({ error: 'Kode barang sudah digunakan' }, { status: 400 });
        }
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
