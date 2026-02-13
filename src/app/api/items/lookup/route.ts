import pool from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { RowDataPacket } from 'mysql2';

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const barcode = searchParams.get('barcode') || '';
    const code = searchParams.get('code') || '';

    if (!barcode && !code) {
        return NextResponse.json({ error: 'barcode or code parameter required' }, { status: 400 });
    }

    try {
        let query = `
            SELECT i.*, c.name as category_name, l.name as location_name 
            FROM items i 
            LEFT JOIN categories c ON i.category_id = c.id 
            LEFT JOIN locations l ON i.location_id = l.id 
            WHERE `;
        const params: string[] = [];

        if (barcode) {
            query += `i.barcode = ?`;
            params.push(barcode);
        } else {
            query += `i.code = ?`;
            params.push(code);
        }

        const [rows] = await pool.query<RowDataPacket[]>(query, params);

        if ((rows as RowDataPacket[]).length === 0) {
            return NextResponse.json({ error: 'Barang tidak ditemukan' }, { status: 404 });
        }

        return NextResponse.json(rows[0]);
    } catch (error) {
        console.error('GET /api/items/lookup error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
