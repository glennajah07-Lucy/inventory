import pool from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
    try {
        const [rows] = await pool.query('SELECT * FROM locations ORDER BY name ASC');
        return NextResponse.json(rows);
    } catch (error) {
        console.error('GET /api/locations error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { name, address, type, phone } = body;
        const [result] = await pool.query(
            'INSERT INTO locations (name, address, type, phone) VALUES (?, ?, ?, ?)',
            [name, address || null, type || 'kantor_cabang', phone || null]
        );
        return NextResponse.json({ success: true, result }, { status: 201 });
    } catch (error) {
        console.error('POST /api/locations error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
